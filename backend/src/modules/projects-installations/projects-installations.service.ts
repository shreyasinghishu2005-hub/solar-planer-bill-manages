import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import {
  CreateInstallationDto,
  CreateProjectDto,
  CreateProjectTaskDto,
  UpdateInstallationDto,
  UpdateProjectDto,
  UpdateProjectStatusDto,
  UpdateProjectTaskDto,
} from './projects-installations.dto';

@Injectable()
export class ProjectsInstallationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  listProjects(status?: string) {
    return this.prisma.project.findMany({
      where: status ? { status } : undefined,
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, city: true } },
        branch: { select: { id: true, code: true, name: true } },
        assignedManager: { select: { id: true, name: true, role: true } },
        installation: true,
        _count: { select: { quotations: true, payments: true, siteSurveys: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateProjectStatus(id: string, dto: UpdateProjectStatusDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        status: dto.status,
        actualCompletionDate: dto.status === 'AFTER_SALES' ? new Date() : project.actualCompletionDate,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_PROJECT_STATUS',
      entityType: 'Project',
      entityId: id,
      details: { projectCode: project.projectCode, status: dto.status },
    });

    return updated;
  }

  listInstallations(progressStatus?: string) {
    return this.prisma.installation.findMany({
      where: progressStatus ? { progressStatus } : undefined,
      include: {
        project: {
          include: {
            consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, fullAddress: true, city: true } },
            materialAllocations: { include: { product: { select: { sku: true, name: true } } } },
          },
        },
        projectManager: { select: { id: true, name: true, email: true } },
      },
      orderBy: { scheduledDate: 'asc' },
    });
  }

  async scheduleInstallation(dto: CreateInstallationDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { installation: true, consumer: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (project.installation) throw new ConflictException('Installation already scheduled for this project');

    const count = await this.prisma.installation.count();
    const installationCode = formatBusinessCode('INS', count + 1, true);
    const defaultChecklist = dto.checklist ?? [
      { item: 'Mounting structure anchor & torque verification', passed: false },
      { item: 'DC string polarity & open-circuit voltage test', passed: false },
      { item: 'AC/DC SPD & earthing resistance < 2 ohm', passed: false },
      { item: 'Net meter installation & inverter commissioning', passed: false },
      { item: 'Consumer handover & safety briefing', passed: false },
    ];

    const installation = await this.prisma.installation.create({
      data: {
        installationCode,
        projectId: project.id,
        projectManagerId: dto.projectManagerId ?? actor.sub,
        technicianTeam: dto.technicianTeam,
        scheduledDate: new Date(dto.scheduledDate),
        progressStatus: 'PENDING',
        checklistJson: JSON.stringify(defaultChecklist),
        photosJson: JSON.stringify([]),
      },
      include: { project: true },
    });

    await this.prisma.project.update({
      where: { id: project.id },
      data: { status: 'INSTALLATION' },
    });

    await this.automation.trigger({
      eventType: 'INSTALLATION_SCHEDULED',
      recipientType: 'CONSUMER',
      recipientId: project.consumerId,
      recipientRole: 'CONSUMER',
      title: `Installation Scheduled: ${installationCode}`,
      message: `Team (${dto.technicianTeam}) scheduled for ${new Date(dto.scheduledDate).toDateString()}.`,
      consumerId: project.consumerId,
      employeeId: actor.sub,
      channel: 'WHATSAPP',
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'SCHEDULE_INSTALLATION',
      entityType: 'Installation',
      entityId: installation.id,
      details: { installationCode, projectCode: project.projectCode },
    });

    return installation;
  }

  async updateInstallation(id: string, dto: UpdateInstallationDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.installation.findUnique({
      where: { id },
      include: { project: true },
    });
    if (!existing) throw new NotFoundException('Installation not found');

    const isCompleting = dto.progressStatus === 'COMPLETED' && existing.progressStatus !== 'COMPLETED';
    const certificateCode = isCompleting
      ? formatBusinessCode('CERT', (await this.prisma.installation.count()) + 1, true)
      : existing.certificateCode;

    const updated = await this.prisma.installation.update({
      where: { id },
      data: {
        progressStatus: dto.progressStatus ?? existing.progressStatus,
        technicianTeam: dto.technicianTeam ?? existing.technicianTeam,
        netMeterSerial: dto.netMeterSerial ?? existing.netMeterSerial,
        inverterSerial: dto.inverterSerial ?? existing.inverterSerial,
        handoverNotes: dto.handoverNotes ?? existing.handoverNotes,
        checklistJson: dto.checklist ? JSON.stringify(dto.checklist) : existing.checklistJson,
        photosJson: dto.photos ? JSON.stringify(dto.photos) : existing.photosJson,
        commissioningDate: isCompleting ? new Date() : existing.commissioningDate,
        certificateCode,
      },
    });

    if (dto.progressStatus === 'IN_PROGRESS') {
      await this.prisma.project.update({
        where: { id: existing.projectId },
        data: { status: 'INSTALLATION' },
      });
    }

    if (isCompleting) {
      await this.prisma.project.update({
        where: { id: existing.projectId },
        data: { status: 'AFTER_SALES', actualCompletionDate: new Date() },
      });

      // Automatically issue standard Panel, Inverter & Workmanship warranties if none exist yet
      const existingWarranties = await this.prisma.warranty.count({
        where: { projectId: existing.projectId },
      });
      if (existingWarranties === 0) {
        const now = new Date();
        const addYears = (yrs: number) => new Date(now.getFullYear() + yrs, now.getMonth(), now.getDate());
        const baseCount = await this.prisma.warranty.count();
        await this.prisma.warranty.createMany({
          data: [
            {
              warrantyCode: formatBusinessCode('WRN', baseCount + 1, true),
              consumerId: existing.project.consumerId,
              projectId: existing.projectId,
              itemType: 'SOLAR_PANEL',
              brandOrModel: 'Commissioned PV Array',
              startDate: now,
              expiryDate: addYears(25),
              terms: '25-year linear power performance warranty',
            },
            {
              warrantyCode: formatBusinessCode('WRN', baseCount + 2, true),
              consumerId: existing.project.consumerId,
              projectId: existing.projectId,
              itemType: 'INVERTER',
              brandOrModel: 'Solar Inverter Unit',
              serialNumber: updated.inverterSerial ?? undefined,
              startDate: now,
              expiryDate: addYears(7),
              terms: '7-year OEM hardware warranty',
            },
            {
              warrantyCode: formatBusinessCode('WRN', baseCount + 3, true),
              consumerId: existing.project.consumerId,
              projectId: existing.projectId,
              itemType: 'INSTALLATION',
              brandOrModel: 'Turnkey Commissioning & Workmanship',
              startDate: now,
              expiryDate: addYears(5),
              terms: '5-year structural & electrical workmanship warranty',
            },
          ],
        });
      }

      await this.automation.trigger({
        eventType: 'INSTALLATION_COMPLETED',
        recipientType: 'CONSUMER',
        recipientId: existing.project.consumerId,
        recipientRole: 'CONSUMER',
        title: `Installation Completed (${certificateCode})`,
        message: `Project ${existing.project.projectCode} commissioned. Handover certificate and warranties are now active in your portal.`,
        consumerId: existing.project.consumerId,
        employeeId: actor.sub,
        channel: 'EMAIL',
      });
    }

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: isCompleting ? 'COMMISSION_INSTALLATION' : 'UPDATE_INSTALLATION',
      entityType: 'Installation',
      entityId: id,
      details: { installationCode: existing.installationCode, progressStatus: updated.progressStatus },
    });

    return updated;
  }

  async createProject(dto: CreateProjectDto, actor: AuthenticatedUser) {
    const consumer = await this.prisma.consumer.findFirst({
      where: { OR: [{ id: dto.consumerId }, { consumerCode: dto.consumerId }] },
    });
    if (!consumer) throw new NotFoundException('Consumer not found');

    const count = await this.prisma.project.count();
    const projectCode = formatBusinessCode('PRJ', count + 1, true);
    const project = await this.prisma.project.create({
      data: {
        projectCode,
        title: dto.title.trim(),
        consumerId: consumer.id,
        branchId: consumer.branchId,
        assignedManagerId: dto.assignedManagerId ?? actor.sub,
        status: 'REGISTERED',
        systemType: dto.systemType ?? 'ON_GRID',
        capacityKw: dto.capacityKw ?? consumer.solarRequirementKw ?? 3,
      },
      include: { consumer: true },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_PROJECT',
      entityType: 'Project',
      entityId: project.id,
      details: { projectCode, consumerCode: consumer.consumerCode },
    });

    return project;
  }

  async getProjectById(id: string) {
    const project = await this.prisma.project.findFirst({
      where: { OR: [{ id }, { projectCode: id }] },
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, city: true } },
        assignedManager: { select: { id: true, name: true, role: true } },
        siteSurveys: true,
        solarDesigns: true,
        quotations: true,
        orders: true,
        installation: true,
        payments: true,
        tasks: {
          include: { assignedTo: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async updateProject(id: string, dto: UpdateProjectDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');
    const updated = await this.prisma.project.update({
      where: { id },
      data: {
        title: dto.title ?? existing.title,
        systemType: dto.systemType ?? existing.systemType,
        capacityKw: dto.capacityKw ?? existing.capacityKw,
        assignedManagerId: dto.assignedManagerId ?? existing.assignedManagerId,
        status: dto.status ?? existing.status,
      },
    });
    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_PROJECT',
      entityType: 'Project',
      entityId: id,
    });
    return updated;
  }

  async getProjectTimeline(id: string) {
    const p = await this.getProjectById(id);
    const events: Array<{ timestamp: Date; stage: string; title: string }> = [
      { timestamp: p.createdAt, stage: 'REGISTERED', title: `Project ${p.projectCode} created` },
    ];
    for (const s of p.siteSurveys) {
      events.push({ timestamp: s.createdAt, stage: 'SITE_SURVEY', title: `Survey ${s.surveyCode} (${s.status})` });
    }
    for (const d of p.solarDesigns) {
      events.push({ timestamp: d.createdAt, stage: 'SOLAR_PLANNING', title: `Design ${d.designCode} v${d.version} (${d.finalCapacityKw} kW)` });
    }
    for (const q of p.quotations) {
      events.push({ timestamp: q.createdAt, stage: 'QUOTATION', title: `Quotation ${q.quotationCode} v${q.version} (${q.status})` });
    }
    for (const o of p.orders) {
      events.push({ timestamp: o.createdAt, stage: 'ORDER_CONFIRMED', title: `Order ${o.orderCode} (${o.contractStatus})` });
    }
    if (p.installation) {
      events.push({
        timestamp: p.installation.createdAt,
        stage: 'INSTALLATION',
        title: `Installation ${p.installation.installationCode} (${p.installation.progressStatus})`,
      });
    }
    for (const pay of p.payments) {
      events.push({
        timestamp: pay.createdAt,
        stage: 'PAYMENT',
        title: `Payment ${pay.paymentCode} — ₹${pay.amount.toLocaleString('en-IN')}`,
      });
    }
    events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return { projectCode: p.projectCode, status: p.status, events };
  }

  async listProjectTasks(projectId: string) {
    return this.prisma.projectTask.findMany({
      where: { projectId },
      include: { assignedTo: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProjectTask(projectId: string, dto: CreateProjectTaskDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    const task = await this.prisma.projectTask.create({
      data: {
        projectId,
        title: dto.title.trim(),
        description: dto.description,
        priority: dto.priority ?? 'MEDIUM',
        assignedToId: dto.assignedToId ?? actor.sub,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: { assignedTo: { select: { id: true, name: true, role: true } } },
    });
    return task;
  }

  async updateProjectTask(taskId: string, dto: UpdateProjectTaskDto) {
    const existing = await this.prisma.projectTask.findUnique({ where: { id: taskId } });
    if (!existing) throw new NotFoundException('Task not found');
    return this.prisma.projectTask.update({
      where: { id: taskId },
      data: {
        status: dto.status ?? existing.status,
        priority: dto.priority ?? existing.priority,
        assignedToId: dto.assignedToId ?? existing.assignedToId,
      },
      include: { assignedTo: { select: { id: true, name: true, role: true } } },
    });
  }

  async getInstallationById(id: string) {
    const inst = await this.prisma.installation.findUnique({
      where: { id },
      include: {
        project: {
          include: {
            consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, city: true } },
            materialAllocations: { include: { product: true } },
          },
        },
        projectManager: { select: { id: true, name: true, email: true } },
      },
    });
    if (!inst) throw new NotFoundException('Installation not found');
    return inst;
  }

  async renderCertificateHtml(id: string): Promise<string> {
    const inst = await this.prisma.installation.findUnique({
      where: { id },
      include: { project: { include: { consumer: true } }, projectManager: true },
    });
    if (!inst) throw new NotFoundException('Installation not found');

    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Commissioning Certificate ${inst.certificateCode || inst.installationCode}</title>
<style>body{font-family:Arial,sans-serif;padding:36px;max-width:780px;margin:auto;border:4px double #0369a1}h1{color:#0369a1}</style></head>
<body>
<h1>Solar Planner — Installation & Commissioning Certificate</h1>
<p><strong>Certificate ID:</strong> ${inst.certificateCode || 'PENDING'} | <strong>Installation ID:</strong> ${inst.installationCode}</p>
<p><strong>Consumer:</strong> ${inst.project.consumer.name} (${inst.project.consumer.consumerCode})</p>
<p><strong>Project:</strong> ${inst.project.projectCode} — ${inst.project.title} (${inst.project.capacityKw} kW ${inst.project.systemType})</p>
<p><strong>Net Meter Serial:</strong> ${inst.netMeterSerial || 'N/A'} | <strong>Inverter Serial:</strong> ${inst.inverterSerial || 'N/A'}</p>
<p><strong>Team:</strong> ${inst.technicianTeam} | <strong>Commissioned Date:</strong> ${inst.commissioningDate ? inst.commissioningDate.toISOString().slice(0, 10) : 'In Progress'}</p>
<p><strong>Handover Notes:</strong> ${inst.handoverNotes || 'Standard safety and earthing checks completed.'}</p>
</body></html>`;
  }
}
