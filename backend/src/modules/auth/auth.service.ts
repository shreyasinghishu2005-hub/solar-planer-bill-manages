import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles.constant';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import {
  ChangePasswordDto,
  ConsumerLoginDto,
  ForgotPasswordDto,
  RegisterUserDto,
  ResetPasswordDto,
  StaffLoginDto,
  VerifyOtpDto,
} from './auth.dto';

@Injectable()
export class AuthService {
  private readonly verifiedCredentialCache = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditLog: AuditLogService,
  ) {}

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private async verifyPasswordFast(id: string, storedHash: string, rawPassword: string): Promise<boolean> {
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${id}:${storedHash}:${rawPassword}`)
      .digest('hex');
    const cachedUntil = this.verifiedCredentialCache.get(cacheKey);
    if (cachedUntil && cachedUntil > Date.now()) {
      return true;
    }
    const valid = await bcrypt.compare(rawPassword, storedHash);
    if (valid) {
      if (this.verifiedCredentialCache.size > 300) {
        this.verifiedCredentialCache.clear();
      }
      this.verifiedCredentialCache.set(cacheKey, Date.now() + 5 * 60_000);
    }
    return valid;
  }

  private async issueSessionTokens(
    actor: AuthenticatedUser,
    meta?: { userAgent?: string; ipAddress?: string },
  ) {
    const accessToken = await this.jwtService.signAsync(actor, {
      secret: process.env.JWT_SECRET || 'solar-planner-local-dev-jwt-secret-2026',
      expiresIn: '12h',
    });

    const refreshToken = await this.jwtService.signAsync(
      { sub: actor.sub, actorType: actor.actorType, jti: crypto.randomUUID() },
      {
        secret: process.env.JWT_REFRESH_SECRET || 'solar-planner-local-dev-refresh-secret-2026',
        expiresIn: '7d',
      },
    );

    await this.prisma.authSession.create({
      data: {
        actorType: actor.actorType,
        employeeId: actor.actorType === 'EMPLOYEE' ? actor.sub : null,
        consumerId: actor.actorType === 'CONSUMER' ? actor.sub : null,
        refreshTokenHash: this.hashToken(refreshToken),
        userAgent: meta?.userAgent,
        ipAddress: meta?.ipAddress,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken, user: actor };
  }

  async staffLogin(dto: StaffLoginDto, meta?: { userAgent?: string; ipAddress?: string }) {
    const employee = await this.prisma.employee.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: { branch: true },
    });
    if (!employee || employee.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials or inactive employee account');
    }

    const validPassword = await this.verifyPasswordFast(employee.id, employee.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (employee.mfaEnabled) {
      const expectedCode = employee.mfaSecret || '654321';
      if (!dto.mfaCode) {
        return {
          mfaRequired: true,
          email: employee.email,
          demoMfaHint: expectedCode,
          message: 'Multi-factor authentication required. Provide 6-digit MFA code.',
        };
      }
      if (dto.mfaCode.trim() !== expectedCode) {
        throw new UnauthorizedException('Invalid MFA verification code');
      }
    }

    const actor: AuthenticatedUser = {
      sub: employee.id,
      actorType: 'EMPLOYEE',
      role: employee.role,
      email: employee.email,
      name: employee.name,
      branchId: employee.branchId,
    };

    const [result] = await Promise.all([
      this.issueSessionTokens(actor, meta),
      this.prisma.employee.update({
        where: { id: employee.id },
        data: { lastLoginAt: new Date() },
      }),
      this.auditLog.record({
        actorType: 'EMPLOYEE',
        actorId: employee.id,
        actorEmail: employee.email,
        action: 'STAFF_LOGIN',
        entityType: 'Employee',
        entityId: employee.id,
        details: { role: employee.role, branch: employee.branch.code },
      }),
    ]);

    return {
      ...result,
      branch: employee.branch,
      mfaEnabled: employee.mfaEnabled,
    };
  }

  async consumerLogin(dto: ConsumerLoginDto, meta?: { userAgent?: string; ipAddress?: string }) {
    const idTrimmed = dto.identifier.trim();
    const consumer = await this.prisma.consumer.findFirst({
      where: {
        OR: [
          { email: idTrimmed.toLowerCase() },
          { mobile: idTrimmed },
          { consumerCode: idTrimmed.toUpperCase() },
        ],
      },
    });

    if (!consumer || consumer.status !== 'ACTIVE') {
      throw new UnauthorizedException('Consumer account not found or inactive');
    }

    const validPassword = await this.verifyPasswordFast(consumer.id, consumer.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid consumer password');
    }

    const actor: AuthenticatedUser = {
      sub: consumer.id,
      actorType: 'CONSUMER',
      role: ROLES.CONSUMER,
      email: consumer.email || `${consumer.consumerCode}@portal.local`,
      name: consumer.name,
      branchId: consumer.branchId,
    };

    const [result] = await Promise.all([
      this.issueSessionTokens(actor, meta),
      this.auditLog.record({
        actorType: 'CONSUMER',
        actorId: consumer.id,
        actorEmail: actor.email,
        action: 'CONSUMER_LOGIN',
        entityType: 'Consumer',
        entityId: consumer.id,
        details: { consumerCode: consumer.consumerCode },
      }),
    ]);

    return { ...result, consumerCode: consumer.consumerCode };
  }

  async refreshAccessToken(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string; actorType: 'EMPLOYEE' | 'CONSUMER' }>(
        refreshToken,
        { secret: process.env.JWT_REFRESH_SECRET || 'solar-planner-local-dev-refresh-secret-2026' },
      );

      const session = await this.prisma.authSession.findFirst({
        where: {
          refreshTokenHash: this.hashToken(refreshToken),
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
      });
      if (!session) {
        throw new UnauthorizedException('Refresh session expired or revoked');
      }

      if (payload.actorType === 'EMPLOYEE') {
        const emp = await this.prisma.employee.findUnique({ where: { id: payload.sub } });
        if (!emp || emp.status !== 'ACTIVE') throw new UnauthorizedException('Inactive employee');
        const actor: AuthenticatedUser = {
          sub: emp.id,
          actorType: 'EMPLOYEE',
          role: emp.role,
          email: emp.email,
          name: emp.name,
          branchId: emp.branchId,
        };
        const accessToken = await this.jwtService.signAsync(actor, {
          secret: process.env.JWT_SECRET || 'solar-planner-local-dev-jwt-secret-2026',
          expiresIn: '12h',
        });
        return { accessToken, user: actor };
      }

      const cons = await this.prisma.consumer.findUnique({ where: { id: payload.sub } });
      if (!cons || cons.status !== 'ACTIVE') throw new UnauthorizedException('Inactive consumer');
      const actor: AuthenticatedUser = {
        sub: cons.id,
        actorType: 'CONSUMER',
        role: ROLES.CONSUMER,
        email: cons.email || `${cons.consumerCode}@portal.local`,
        name: cons.name,
        branchId: cons.branchId,
      };
      const accessToken = await this.jwtService.signAsync(actor, {
        secret: process.env.JWT_SECRET || 'solar-planner-local-dev-jwt-secret-2026',
        expiresIn: '12h',
      });
      return { accessToken, user: actor };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(refreshToken: string) {
    await this.prisma.authSession.updateMany({
      where: { refreshTokenHash: this.hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async getProfile(user: AuthenticatedUser) {
    if (user.actorType === 'CONSUMER') {
      const consumer = await this.prisma.consumer.findUnique({
        where: { id: user.sub },
        select: {
          id: true,
          consumerCode: true,
          name: true,
          mobile: true,
          email: true,
          city: true,
          state: true,
          consumerType: true,
        },
      });
      return { ...user, profile: consumer };
    }
    const employee = await this.prisma.employee.findUnique({
      where: { id: user.sub },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        mfaEnabled: true,
        lastLoginAt: true,
        branch: true,
      },
    });
    return { ...user, profile: employee };
  }

  async listSessions(user: AuthenticatedUser) {
    return this.prisma.authSession.findMany({
      where: user.actorType === 'EMPLOYEE' ? { employeeId: user.sub } : { consumerId: user.sub },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        actorType: true,
        userAgent: true,
        ipAddress: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true,
      },
    });
  }

  async toggleMfa(user: AuthenticatedUser, enabled: boolean) {
    if (user.actorType !== 'EMPLOYEE') {
      throw new UnauthorizedException('Only staff accounts manage MFA settings here');
    }
    const updated = await this.prisma.employee.update({
      where: { id: user.sub },
      data: { mfaEnabled: enabled, mfaSecret: enabled ? '654321' : null },
      select: { id: true, email: true, mfaEnabled: true },
    });
    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: user.sub,
      actorEmail: user.email,
      action: enabled ? 'MFA_ENABLED' : 'MFA_DISABLED',
      entityType: 'Employee',
      entityId: user.sub,
    });
    return { ...updated, demoMfaHint: enabled ? '654321' : null };
  }

  async registerConsumer(dto: RegisterUserDto, meta?: { userAgent?: string; ipAddress?: string }) {
    const cleanPhone = dto.phone.trim();
    const cleanEmail = dto.email?.trim().toLowerCase();
    const existing = await this.prisma.consumer.findFirst({
      where: {
        OR: [{ mobile: cleanPhone }, ...(cleanEmail ? [{ email: cleanEmail }] : [])],
      },
    });
    if (existing) {
      throw new ConflictException(`Account already exists (${existing.consumerCode})`);
    }
    const branch = await this.prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!branch) throw new NotFoundException('No default branch configured');

    const count = await this.prisma.consumer.count();
    const consumerCode = formatBusinessCode('CON', count + 1, true);
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const consumer = await this.prisma.consumer.create({
      data: {
        consumerCode,
        name: dto.name.trim(),
        mobile: cleanPhone,
        email: cleanEmail,
        passwordHash,
        state: dto.state?.trim() || branch.state,
        district: dto.city?.trim() || branch.city,
        city: dto.city?.trim() || branch.city,
        pinCode: '302001',
        fullAddress: `${dto.city?.trim() || branch.city}, ${dto.state?.trim() || branch.state}`,
        consumerType: 'RESIDENTIAL',
        branchId: branch.id,
      },
    });

    const actor: AuthenticatedUser = {
      sub: consumer.id,
      actorType: 'CONSUMER',
      role: ROLES.CONSUMER,
      email: consumer.email || `${consumer.consumerCode}@portal.local`,
      name: consumer.name,
      branchId: consumer.branchId,
    };

    const tokens = await this.issueSessionTokens(actor, meta);
    await this.auditLog.record({
      actorType: 'CONSUMER',
      actorId: consumer.id,
      actorEmail: actor.email,
      action: 'CONSUMER_REGISTER',
      entityType: 'Consumer',
      entityId: consumer.id,
      details: { consumerCode },
    });
    return { ...tokens, consumerCode };
  }

  async changePassword(user: AuthenticatedUser, dto: ChangePasswordDto) {
    if (user.actorType === 'EMPLOYEE') {
      const emp = await this.prisma.employee.findUnique({ where: { id: user.sub } });
      if (!emp) throw new NotFoundException('Employee not found');
      const ok = await bcrypt.compare(dto.currentPassword, emp.passwordHash);
      if (!ok) throw new UnauthorizedException('Current password is incorrect');
      const passwordHash = await bcrypt.hash(dto.newPassword, 10);
      await this.prisma.employee.update({ where: { id: emp.id }, data: { passwordHash } });
    } else {
      const cons = await this.prisma.consumer.findUnique({ where: { id: user.sub } });
      if (!cons) throw new NotFoundException('Consumer not found');
      const ok = await bcrypt.compare(dto.currentPassword, cons.passwordHash);
      if (!ok) throw new UnauthorizedException('Current password is incorrect');
      const passwordHash = await bcrypt.hash(dto.newPassword, 10);
      await this.prisma.consumer.update({ where: { id: cons.id }, data: { passwordHash } });
    }

    await this.auditLog.record({
      actorType: user.actorType,
      actorId: user.sub,
      actorEmail: user.email,
      action: 'CHANGE_PASSWORD',
      entityType: user.actorType === 'EMPLOYEE' ? 'Employee' : 'Consumer',
      entityId: user.sub,
    });

    return { updated: true, message: 'Password updated successfully' };
  }

  async revokeSession(sessionId: string, user: AuthenticatedUser) {
    const session = await this.prisma.authSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Session not found');
    const ownsSession =
      (user.actorType === 'EMPLOYEE' && session.employeeId === user.sub) ||
      (user.actorType === 'CONSUMER' && session.consumerId === user.sub) ||
      user.role === ROLES.SUPER_ADMIN ||
      user.role === ROLES.ADMIN;
    if (!ownsSession) throw new UnauthorizedException('Cannot revoke another user session');

    await this.prisma.authSession.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
    return { revoked: true, sessionId };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const id = dto.identifier.trim();
    const emp = await this.prisma.employee.findUnique({ where: { email: id.toLowerCase() } });
    const cons = !emp
      ? await this.prisma.consumer.findFirst({
          where: { OR: [{ email: id.toLowerCase() }, { mobile: id }, { consumerCode: id.toUpperCase() }] },
        })
      : null;

    if (!emp && !cons) {
      return { sent: true, message: 'If an account matches, a recovery OTP has been issued.', demoOtp: '654321' };
    }

    await this.auditLog.record({
      actorType: emp ? 'EMPLOYEE' : 'CONSUMER',
      actorId: (emp?.id || cons?.id)!,
      actorEmail: (emp?.email || cons?.email || cons?.consumerCode)!,
      action: 'PASSWORD_RESET_OTP_ISSUED',
      entityType: emp ? 'Employee' : 'Consumer',
      entityId: (emp?.id || cons?.id)!,
    });

    return {
      sent: true,
      message: 'Recovery OTP dispatched (use 654321 in local dev environment).',
      demoOtp: '654321',
    };
  }

  verifyOtp(dto: VerifyOtpDto) {
    if (dto.otp.trim() !== '654321') {
      throw new BadRequestException('Invalid OTP verification code');
    }
    return { verified: true, identifier: dto.identifier.trim() };
  }

  async resetPassword(dto: ResetPasswordDto) {
    this.verifyOtp({ identifier: dto.identifier, otp: dto.otp });
    const id = dto.identifier.trim();
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    const emp = await this.prisma.employee.findUnique({ where: { email: id.toLowerCase() } });
    if (emp) {
      await this.prisma.employee.update({ where: { id: emp.id }, data: { passwordHash } });
      return { reset: true, actorType: 'EMPLOYEE' };
    }

    const cons = await this.prisma.consumer.findFirst({
      where: { OR: [{ email: id.toLowerCase() }, { mobile: id }, { consumerCode: id.toUpperCase() }] },
    });
    if (!cons) throw new NotFoundException('Account not found');
    await this.prisma.consumer.update({ where: { id: cons.id }, data: { passwordHash } });
    return { reset: true, actorType: 'CONSUMER' };
  }
}
