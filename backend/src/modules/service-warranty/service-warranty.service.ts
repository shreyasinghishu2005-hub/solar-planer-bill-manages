import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import {
  AddTicketCommentDto,
  CreateAmcDto,
  CreateMaintenanceVisitDto,
  CreateTicketDto,
  UpdateTicketDto,
} from './service-warranty.dto';

@Injectable()
export class ServiceWarrantyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  listTickets(status?: string) {
    return this.prisma.serviceTicket.findMany({
      where: status ? { status } : undefined,
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, city: true } },
        project: { select: { id: true, projectCode: true, title: true } },
        assignedTechnician: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTicket(dto: CreateTicketDto, actor: AuthenticatedUser) {
    const consumer = await this.prisma.consumer.findUnique({ where: { id: dto.consumerId } });
    if (!consumer) throw new NotFoundException('Consumer not found');

    const count = await this.prisma.serviceTicket.count();
    const ticketNumber = formatBusinessCode('TKT', count + 1, true);

    const ticket = await this.prisma.serviceTicket.create({
      data: {
        ticketNumber,
        consumerId: dto.consumerId,
        projectId: dto.projectId ?? null,
        category: dto.category,
        priority: dto.priority,
        severity: dto.severity ?? 'MODERATE',
        description: dto.description,
        status: 'OPEN',
      },
      include: { consumer: true, project: true },
    });

    await this.automation.trigger({
      eventType: 'COMPLAINT_RECEIVED',
      recipientType: 'ROLE',
      recipientRole: 'SERVICE_MANAGER',
      title: `New Service Ticket ${ticketNumber} (${dto.priority})`,
      message: `${consumer.name}: ${dto.category} — ${dto.description}`,
      consumerId: consumer.id,
    });

    await this.auditLog.record({
      actorType: actor.actorType,
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_SERVICE_TICKET',
      entityType: 'ServiceTicket',
      entityId: ticket.id,
      details: { ticketNumber, category: dto.category, priority: dto.priority },
    });

    return ticket;
  }

  async updateTicket(id: string, dto: UpdateTicketDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.serviceTicket.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Service ticket not found');

    const resolvedAt =
      (dto.status === 'RESOLVED' || dto.status === 'CLOSED') && !existing.resolvedAt
        ? new Date()
        : existing.resolvedAt;

    const updated = await this.prisma.serviceTicket.update({
      where: { id },
      data: {
        status: dto.status ?? existing.status,
        assignedTechnicianId: dto.assignedTechnicianId ?? existing.assignedTechnicianId,
        visitScheduledAt: dto.visitScheduledAt
          ? new Date(dto.visitScheduledAt)
          : existing.visitScheduledAt,
        resolutionNotes: dto.resolutionNotes ?? existing.resolutionNotes,
        beforePhotoUrl: dto.beforePhotoUrl ?? existing.beforePhotoUrl,
        afterPhotoUrl: dto.afterPhotoUrl ?? existing.afterPhotoUrl,
        customerRating: dto.customerRating ?? existing.customerRating,
        customerFeedback: dto.customerFeedback ?? existing.customerFeedback,
        resolvedAt,
      },
    });

    await this.auditLog.record({
      actorType: actor.actorType,
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_SERVICE_TICKET',
      entityType: 'ServiceTicket',
      entityId: id,
      details: { ticketNumber: existing.ticketNumber, status: updated.status },
    });

    return updated;
  }

  listWarranties() {
    return this.prisma.warranty.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true } },
        project: { select: { projectCode: true, title: true } },
      },
      orderBy: { expiryDate: 'asc' },
    });
  }

  listAmcContracts() {
    return this.prisma.amcContract.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true, mobile: true } },
        project: { select: { projectCode: true, title: true } },
      },
      orderBy: { endDate: 'asc' },
    });
  }

  async createAmc(dto: CreateAmcDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const now = new Date();
    const endDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
    const nextVisit = new Date(now.getTime() + (365 / dto.visitsPerYear) * 24 * 3600 * 1000);
    const count = await this.prisma.amcContract.count();

    const amc = await this.prisma.amcContract.create({
      data: {
        contractCode: formatBusinessCode('AMC', count + 1, true),
        consumerId: project.consumerId,
        projectId: project.id,
        planName: dto.planName,
        annualFee: dto.annualFee,
        startDate: now,
        endDate,
        visitsPerYear: dto.visitsPerYear,
        nextPreventiveVisitAt: nextVisit,
        status: 'ACTIVE',
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_AMC_CONTRACT',
      entityType: 'AmcContract',
      entityId: amc.id,
      details: { contractCode: amc.contractCode, annualFee: dto.annualFee },
    });

    return amc;
  }

  async runRenewalChecks() {
    const in60Days = new Date(Date.now() + 60 * 24 * 3600 * 1000);
    const expiringAmcs = await this.prisma.amcContract.findMany({
      where: { endDate: { lte: in60Days }, status: 'ACTIVE' },
      include: { consumer: true },
    });

    for (const amc of expiringAmcs) {
      await this.prisma.amcContract.update({
        where: { id: amc.id },
        data: { status: 'RENEWAL_DUE' },
      });
      await this.automation.trigger({
        eventType: 'AMC_EXPIRING',
        recipientType: 'CONSUMER',
        recipientId: amc.consumerId,
        recipientRole: 'CONSUMER',
        title: `AMC Renewal Due: ${amc.contractCode}`,
        message: `Annual Maintenance Contract for ${amc.consumer.name} expires on ${amc.endDate.toISOString().slice(0, 10)}.`,
        consumerId: amc.consumerId,
        channel: 'WHATSAPP',
      });
    }

    return { expiringAmcNotified: expiringAmcs.length };
  }

  async getTicketById(id: string) {
    const ticket = await this.prisma.serviceTicket.findUnique({
      where: { id },
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, city: true } },
        project: { select: { id: true, projectCode: true, title: true } },
        assignedTechnician: { select: { id: true, name: true, phone: true } },
        comments: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Service ticket not found');
    return ticket;
  }

  async addTicketComment(ticketId: string, dto: AddTicketCommentDto, actor: AuthenticatedUser) {
    const ticket = await this.prisma.serviceTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Service ticket not found');
    return this.prisma.ticketComment.create({
      data: {
        ticketId,
        authorType: actor.actorType,
        authorName: actor.name,
        comment: dto.comment.trim(),
      },
    });
  }

  listMaintenanceVisits() {
    return this.prisma.maintenanceVisit.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true, city: true } },
        project: { select: { projectCode: true, title: true } },
        amcContract: { select: { contractCode: true, planName: true } },
        technician: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { scheduledDate: 'asc' },
    });
  }

  async createMaintenanceVisit(dto: CreateMaintenanceVisitDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');
    const count = await this.prisma.maintenanceVisit.count();
    const visitCode = formatBusinessCode('VST', count + 1, true);
    const visit = await this.prisma.maintenanceVisit.create({
      data: {
        visitCode,
        consumerId: project.consumerId,
        projectId: project.id,
        amcContractId: dto.amcContractId ?? null,
        technicianId: dto.technicianId ?? actor.sub,
        scheduledDate: new Date(dto.scheduledDate),
        status: 'SCHEDULED',
        notes: dto.notes,
      },
      include: { consumer: true, project: true, technician: { select: { id: true, name: true } } },
    });
    return visit;
  }

  async updateMaintenanceVisit(id: string, status: string, notes?: string) {
    const existing = await this.prisma.maintenanceVisit.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Maintenance visit not found');
    return this.prisma.maintenanceVisit.update({
      where: { id },
      data: { status, ...(notes !== undefined ? { notes } : {}) },
    });
  }
}
