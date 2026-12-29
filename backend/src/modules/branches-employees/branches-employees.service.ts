import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ROLE_PERMISSION_MATRIX } from '../../common/constants/roles.constant';
import { CreateBranchDto, CreateEmployeeDto, UpdateEmployeeDto } from './branches-employees.dto';

@Injectable()
export class BranchesEmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  listBranches() {
    return this.prisma.branch.findMany({ orderBy: { createdAt: 'asc' } });
  }

  async createBranch(dto: CreateBranchDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.branch.findUnique({ where: { code: dto.code.trim().toUpperCase() } });
    if (existing) throw new ConflictException('Branch code already exists');

    const branch = await this.prisma.branch.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        city: dto.city.trim(),
        state: dto.state.trim(),
        address: dto.address.trim(),
        phone: dto.phone.trim(),
        email: dto.email?.trim().toLowerCase(),
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_BRANCH',
      entityType: 'Branch',
      entityId: branch.id,
      details: { code: branch.code, city: branch.city },
    });

    return branch;
  }

  listEmployees() {
    return this.prisma.employee.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        branchId: true,
        mfaEnabled: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        branch: { select: { id: true, code: true, name: true, city: true } },
      },
    });
  }

  async createEmployee(dto: CreateEmployeeDto, actor: AuthenticatedUser) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.employee.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Employee email already registered');

    const branch = await this.prisma.branch.findUnique({ where: { id: dto.branchId } });
    if (!branch) throw new NotFoundException('Branch not found');

    const count = await this.prisma.employee.count();
    const employeeCode = `EMP-${String(count + 1).padStart(4, '0')}`;
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.prisma.employee.create({
      data: {
        employeeCode,
        name: dto.name.trim(),
        email,
        phone: dto.phone.trim(),
        passwordHash,
        role: dto.role,
        branchId: dto.branchId,
        mfaEnabled: dto.mfaEnabled ?? false,
        mfaSecret: dto.mfaEnabled ? '654321' : null,
      },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        branchId: true,
        mfaEnabled: true,
        status: true,
        branch: true,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: created.id,
      details: { role: created.role, email: created.email },
    });

    return created;
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.employee.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Employee not found');

    const updated = await this.prisma.employee.update({
      where: { id },
      data: {
        name: dto.name,
        phone: dto.phone,
        role: dto.role,
        branchId: dto.branchId,
        status: dto.status,
        mfaEnabled: dto.mfaEnabled,
        mfaSecret: dto.mfaEnabled === undefined ? existing.mfaSecret : dto.mfaEnabled ? '654321' : null,
      },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        branchId: true,
        mfaEnabled: true,
        status: true,
        branch: true,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: id,
      details: { role: updated.role, status: updated.status },
    });

    return updated;
  }

  getRolesMatrix() {
    return ROLE_PERMISSION_MATRIX;
  }

  listAuditLogs(limit = 50, entityType?: string) {
    return this.auditLog.listRecent(limit, entityType);
  }

  listNotifications(user: AuthenticatedUser) {
    return this.automation.listNotifications(user.role);
  }

  markNotificationRead(id: string) {
    return this.automation.markAsRead(id);
  }

  async getEmployeeById(id: string) {
    const emp = await this.prisma.employee.findUnique({
      where: { id },
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        branchId: true,
        mfaEnabled: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        branch: true,
      },
    });
    if (!emp) throw new NotFoundException('Employee not found');
    return emp;
  }

  async sendNotification(
    dto: { title: string; message: string; recipientRole?: string; channel?: 'IN_APP' | 'WHATSAPP' | 'EMAIL' | 'SMS' },
    actor: AuthenticatedUser,
  ) {
    return this.automation.trigger({
      eventType: 'NEW_ENQUIRY',
      title: dto.title,
      message: dto.message,
      recipientType: 'ROLE',
      recipientRole: dto.recipientRole || 'ADMIN',
      channel: dto.channel || 'IN_APP',
      employeeId: actor.sub,
    });
  }

  async getNotificationPreferences(user: AuthenticatedUser) {
    return this.prisma.notificationPreference.upsert({
      where: { actorType_actorId: { actorType: user.actorType, actorId: user.sub } },
      update: {},
      create: {
        actorType: user.actorType,
        actorId: user.sub,
        inAppEnabled: true,
        emailEnabled: true,
        whatsappEnabled: true,
        smsEnabled: false,
      },
    });
  }

  async updateNotificationPreferences(
    user: AuthenticatedUser,
    dto: { inAppEnabled?: boolean; emailEnabled?: boolean; whatsappEnabled?: boolean; smsEnabled?: boolean },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { actorType_actorId: { actorType: user.actorType, actorId: user.sub } },
      update: {
        ...(dto.inAppEnabled !== undefined ? { inAppEnabled: dto.inAppEnabled } : {}),
        ...(dto.emailEnabled !== undefined ? { emailEnabled: dto.emailEnabled } : {}),
        ...(dto.whatsappEnabled !== undefined ? { whatsappEnabled: dto.whatsappEnabled } : {}),
        ...(dto.smsEnabled !== undefined ? { smsEnabled: dto.smsEnabled } : {}),
      },
      create: {
        actorType: user.actorType,
        actorId: user.sub,
        inAppEnabled: dto.inAppEnabled ?? true,
        emailEnabled: dto.emailEnabled ?? true,
        whatsappEnabled: dto.whatsappEnabled ?? true,
        smsEnabled: dto.smsEnabled ?? false,
      },
    });
  }
}
