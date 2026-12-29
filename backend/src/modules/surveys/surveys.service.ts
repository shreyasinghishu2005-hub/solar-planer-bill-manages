import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { CreateSurveyDto } from './surveys.dto';

@Injectable()
export class SurveysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  list(projectId?: string) {
    return this.prisma.siteSurvey.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: {
          select: {
            id: true,
            projectCode: true,
            title: true,
            consumer: { select: { id: true, consumerCode: true, name: true, city: true } },
          },
        },
        engineer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateSurveyDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const roofAreaSqFt =
      dto.areaUnit === 'SQ_M' ? Number((dto.roofArea * 10.7639).toFixed(1)) : dto.roofArea;

    const count = await this.prisma.siteSurvey.count();
    const surveyCode = formatBusinessCode('SRV', count + 1, true);
    const status = dto.status ?? 'COMPLETED';

    const survey = await this.prisma.siteSurvey.create({
      data: {
        surveyCode,
        projectId: dto.projectId,
        engineerId: actor.sub,
        roofAreaSqFt,
        roofDirection: dto.roofDirection,
        roofType: dto.roofType,
        shadowPercentage: dto.shadowPercentage ?? 5,
        gpsLat: dto.gpsLat,
        gpsLng: dto.gpsLng,
        monthlyUnitsKwh: dto.monthlyUnitsKwh,
        averageBillAmount: dto.averageBillAmount,
        connectionType: dto.connectionType,
        notes: dto.notes,
        status,
      },
    });

    if (status === 'COMPLETED') {
      await this.prisma.project.update({
        where: { id: project.id },
        data: { status: 'SOLAR_PLANNING' },
      });

      await this.automation.trigger({
        eventType: 'SURVEY_COMPLETED',
        recipientType: 'ROLE',
        recipientRole: 'PROJECT_MANAGER',
        title: `Site Survey Completed: ${survey.surveyCode}`,
        message: `Project ${project.projectCode} survey completed (${roofAreaSqFt} sq.ft ${dto.roofType}, ${dto.roofDirection}). Ready for solar planning.`,
        consumerId: project.consumerId,
        employeeId: actor.sub,
      });
    }

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_SITE_SURVEY',
      entityType: 'SiteSurvey',
      entityId: survey.id,
      details: { surveyCode: survey.surveyCode, projectCode: project.projectCode },
    });

    return survey;
  }

  async getById(id: string) {
    const survey = await this.prisma.siteSurvey.findUnique({
      where: { id },
      include: { project: { include: { consumer: true } }, engineer: { select: { id: true, name: true, email: true } } },
    });
    if (!survey) throw new NotFoundException('Site survey not found');
    return survey;
  }

  async update(id: string, dto: Partial<CreateSurveyDto>, actor: AuthenticatedUser) {
    const existing = await this.prisma.siteSurvey.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Site survey not found');
    const roofAreaSqFt =
      dto.roofArea !== undefined
        ? dto.areaUnit === 'SQ_M'
          ? Number((dto.roofArea * 10.7639).toFixed(1))
          : dto.roofArea
        : existing.roofAreaSqFt;

    const updated = await this.prisma.siteSurvey.update({
      where: { id },
      data: {
        roofAreaSqFt,
        roofDirection: dto.roofDirection ?? existing.roofDirection,
        roofType: dto.roofType ?? existing.roofType,
        shadowPercentage: dto.shadowPercentage ?? existing.shadowPercentage,
        gpsLat: dto.gpsLat ?? existing.gpsLat,
        gpsLng: dto.gpsLng ?? existing.gpsLng,
        monthlyUnitsKwh: dto.monthlyUnitsKwh ?? existing.monthlyUnitsKwh,
        averageBillAmount: dto.averageBillAmount ?? existing.averageBillAmount,
        connectionType: dto.connectionType ?? existing.connectionType,
        notes: dto.notes ?? existing.notes,
        status: dto.status ?? existing.status,
      },
    });

    if (dto.status === 'COMPLETED' && existing.status !== 'COMPLETED') {
      await this.prisma.project.update({
        where: { id: existing.projectId },
        data: { status: 'SOLAR_PLANNING' },
      });
    }

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_SITE_SURVEY',
      entityType: 'SiteSurvey',
      entityId: id,
    });
    return updated;
  }
}
