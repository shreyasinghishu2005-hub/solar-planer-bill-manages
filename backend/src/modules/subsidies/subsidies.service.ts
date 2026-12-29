import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import {
  CreateSubsidyApplicationDto,
  CreateSubsidySchemeDto,
  UpdateSubsidyApplicationDto,
} from './subsidies.dto';

@Injectable()
export class SubsidiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  listSchemes() {
    return this.prisma.subsidyScheme.findMany({ orderBy: { code: 'asc' } });
  }

  async createScheme(dto: CreateSubsidySchemeDto, actor: AuthenticatedUser) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.prisma.subsidyScheme.findUnique({ where: { code } });
    if (exists) throw new ConflictException('Subsidy scheme code already exists');

    const scheme = await this.prisma.subsidyScheme.create({
      data: {
        code,
        name: dto.name,
        consumerCategory: dto.consumerCategory,
        systemType: dto.systemType,
        maxEligibleKw: dto.maxEligibleKw,
        rateFirst2Kw: dto.rateFirst2Kw,
        rateUpTo3Kw: dto.rateUpTo3Kw,
        maxSubsidyCap: dto.maxSubsidyCap,
        rulesDescription: dto.rulesDescription,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_SUBSIDY_SCHEME',
      entityType: 'SubsidyScheme',
      entityId: scheme.id,
      details: { code },
    });

    return scheme;
  }

  async calculateEligibility(consumerType: string, systemType: string, capacityKw: number) {
    const schemes = await this.prisma.subsidyScheme.findMany({ where: { isActive: true } });
    const eligible = schemes.filter(
      (s) =>
        (s.consumerCategory === 'ALL' || s.consumerCategory === consumerType) &&
        (s.systemType === 'ALL' || s.systemType === systemType) &&
        capacityKw > 0,
    );

    const results = eligible.map((s) => {
      const cappedKw = Math.min(capacityKw, s.maxEligibleKw);
      const first2 = Math.min(cappedKw, 2) * s.rateFirst2Kw;
      const tier3 = cappedKw > 2 ? Math.min(cappedKw - 2, 1) * s.rateUpTo3Kw : 0;
      const estimatedSubsidy = Math.min(Math.round(first2 + tier3), s.maxSubsidyCap);
      return {
        schemeId: s.id,
        code: s.code,
        name: s.name,
        estimatedSubsidy,
        rulesDescription: s.rulesDescription,
      };
    });

    return {
      consumerType,
      systemType,
      capacityKw,
      eligibleSchemes: results,
      verificationNotice:
        'Subsidy eligibility and slab rates are configurable estimates and must be verified against current official MNRE/DISCOM guidelines.',
    };
  }

  listApplications() {
    return this.prisma.subsidyApplication.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true, consumerType: true, city: true } },
        project: { select: { projectCode: true, title: true, capacityKw: true, systemType: true } },
        scheme: true,
      },
      orderBy: { submissionDate: 'desc' },
    });
  }

  async getApplicationById(id: string) {
    const app = await this.prisma.subsidyApplication.findUnique({
      where: { id },
      include: { consumer: true, project: true, scheme: true },
    });
    if (!app) throw new NotFoundException('Subsidy application not found');
    return app;
  }

  async createApplication(dto: CreateSubsidyApplicationDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { consumer: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const scheme = await this.prisma.subsidyScheme.findUnique({ where: { id: dto.schemeId } });
    if (!scheme) throw new NotFoundException('Subsidy scheme not found');

    const calc = await this.calculateEligibility(
      project.consumer.consumerType,
      project.systemType,
      project.capacityKw,
    );
    const matched = calc.eligibleSchemes.find((x) => x.schemeId === scheme.id);
    const count = await this.prisma.subsidyApplication.count();
    const applicationRef = dto.applicationRef || formatBusinessCode('SUB', count + 1, true);

    const appRecord = await this.prisma.subsidyApplication.create({
      data: {
        applicationRef,
        projectId: project.id,
        consumerId: project.consumerId,
        schemeId: scheme.id,
        discomName: dto.discomName,
        applicationStatus: 'SUBMITTED',
        inspectionStatus: 'PENDING',
        subsidyAmountEstimated: matched?.estimatedSubsidy ?? 0,
        requiredDocsJson: JSON.stringify([
          'Electricity Bill',
          'Consumer ID Proof',
          'Bank Cancelled Cheque',
          'Net Meter Commissioning Report',
          'DCR Module Serial Declaration',
        ]),
        notes: dto.notes,
      },
      include: { scheme: true, consumer: true, project: true },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_SUBSIDY_APPLICATION',
      entityType: 'SubsidyApplication',
      entityId: appRecord.id,
      details: { applicationRef, estimated: appRecord.subsidyAmountEstimated },
    });

    return appRecord;
  }

  async updateApplication(id: string, dto: UpdateSubsidyApplicationDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.subsidyApplication.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Subsidy application not found');

    const updated = await this.prisma.subsidyApplication.update({
      where: { id },
      data: {
        applicationStatus: dto.applicationStatus ?? existing.applicationStatus,
        inspectionStatus: dto.inspectionStatus ?? existing.inspectionStatus,
        subsidyAmountApproved: dto.subsidyAmountApproved ?? existing.subsidyAmountApproved,
        disbursedAmount: dto.disbursedAmount ?? existing.disbursedAmount,
        disbursedDate:
          dto.applicationStatus === 'DISBURSED' ? new Date() : existing.disbursedDate,
        notes: dto.notes ?? existing.notes,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_SUBSIDY_APPLICATION',
      entityType: 'SubsidyApplication',
      entityId: id,
      details: { applicationStatus: updated.applicationStatus, inspectionStatus: updated.inspectionStatus },
    });

    return updated;
  }
}
