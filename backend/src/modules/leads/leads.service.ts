import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { ConvertLeadDto, CreateLeadDto, CreateLeadFollowUpDto, UpdateLeadDto } from './leads.dto';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  /**
   * Deterministic AI-assisted lead categorization & scoring based on load, bill, and consumer category.
   */
  categorizeLead(input: { consumerType?: string; monthlyBill?: number; estimatedKw?: number; source: string }) {
    const type = input.consumerType || 'RESIDENTIAL';
    const bill = input.monthlyBill || 0;
    const kw = input.estimatedKw || 0;

    let score = 50;
    if (bill >= 15000 || kw >= 10) score += 30;
    else if (bill >= 4000 || kw >= 3) score += 22;
    else if (bill >= 1500) score += 12;

    if (input.source === 'REFERRAL' || input.source === 'WHATSAPP') score += 10;
    if (input.source === 'WEBSITE') score += 6;
    score = Math.min(99, score);

    let aiCategory = 'FOLLOW_UP';
    if ((type === 'COMMERCIAL' || type === 'INDUSTRIAL') && (kw >= 10 || bill >= 15000)) {
      aiCategory = 'COMMERCIAL_HIGH_LOAD';
    } else if (type === 'RESIDENTIAL' && kw > 0 && kw <= 10) {
      aiCategory = 'SUBSIDY_ELIGIBLE';
    } else if (score >= 75) {
      aiCategory = 'HOT_RESIDENTIAL';
    } else if (score < 55) {
      aiCategory = 'LOW_INTENT';
    }

    return { aiCategory, aiScore: score };
  }

  list(status?: string, aiCategory?: string) {
    return this.prisma.lead.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(aiCategory ? { aiCategory } : {}),
      },
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true } },
        assignedTo: { select: { id: true, name: true, role: true } },
        branch: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateLeadDto, actor?: AuthenticatedUser) {
    const cleanMobile = dto.mobile.trim();
    const cleanEmail = dto.email?.trim().toLowerCase();

    const existingConsumer = await this.prisma.consumer.findFirst({
      where: {
        OR: [{ mobile: cleanMobile }, ...(cleanEmail ? [{ email: cleanEmail }] : [])],
      },
    });

    const branchId =
      dto.branchId ||
      actor?.branchId ||
      (await this.prisma.branch.findFirst({ select: { id: true } }))?.id;
    if (!branchId) throw new NotFoundException('Branch not configured');

    const { aiCategory, aiScore } = this.categorizeLead(dto);
    const count = await this.prisma.lead.count();
    const leadCode = formatBusinessCode('LD', count + 1, true);

    const lead = await this.prisma.lead.create({
      data: {
        leadCode,
        source: dto.source,
        status: 'NEW',
        aiCategory,
        aiScore,
        notes: dto.notes,
        nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : new Date(Date.now() + 24 * 3600 * 1000),
        consumerName: dto.consumerName.trim(),
        mobile: cleanMobile,
        email: cleanEmail,
        city: dto.city.trim(),
        consumerType: dto.consumerType || 'RESIDENTIAL',
        monthlyBill: dto.monthlyBill ?? 0,
        estimatedKw: dto.estimatedKw ?? 0,
        consumerId: existingConsumer?.id ?? null,
        assignedToId: dto.assignedToId ?? null,
        branchId,
      },
      include: { consumer: { select: { id: true, consumerCode: true } } },
    });

    await this.automation.trigger({
      eventType: 'NEW_ENQUIRY',
      recipientType: 'ROLE',
      recipientRole: 'SALES_MANAGER',
      title: `New Enquiry ${lead.leadCode} (${aiCategory})`,
      message: `${lead.consumerName} (${lead.city}, ~${lead.estimatedKw} kW) captured via ${lead.source}.`,
      leadId: lead.id,
      consumerId: existingConsumer?.id,
    });

    if (actor) {
      await this.auditLog.record({
        actorType: 'EMPLOYEE',
        actorId: actor.sub,
        actorEmail: actor.email,
        action: 'CREATE_LEAD',
        entityType: 'Lead',
        entityId: lead.id,
        details: { leadCode: lead.leadCode, existingConsumerMatched: Boolean(existingConsumer) },
      });
    }

    return {
      ...lead,
      existingConsumerMatched: Boolean(existingConsumer),
    };
  }

  async update(id: string, dto: UpdateLeadDto, actor: AuthenticatedUser) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        status: dto.status,
        assignedToId: dto.assignedToId,
        notes: dto.notes,
        nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : undefined,
      },
    });

    if (dto.assignedToId && dto.assignedToId !== lead.assignedToId) {
      await this.automation.trigger({
        eventType: 'LEAD_ASSIGNED',
        recipientType: 'EMPLOYEE',
        recipientId: dto.assignedToId,
        recipientRole: 'SALES_EXECUTIVE',
        title: `Lead Assigned: ${lead.leadCode}`,
        message: `You have been assigned ${lead.consumerName} (${lead.mobile}).`,
        leadId: lead.id,
        employeeId: actor.sub,
      });
    }

    return updated;
  }

  /**
   * Converts a Lead to a Project, reusing an existing Consumer ID if matched (zero duplicate consumers).
   */
  async convertToConsumerAndProject(id: string, dto: ConvertLeadDto, actor: AuthenticatedUser) {
    const lead = await this.prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundException('Lead not found');

    let consumer = await this.prisma.consumer.findFirst({
      where: {
        OR: [
          ...(lead.consumerId ? [{ id: lead.consumerId }] : []),
          { mobile: lead.mobile },
          ...(lead.email ? [{ email: lead.email }] : []),
        ],
      },
    });

    let createdNewConsumer = false;
    if (!consumer) {
      createdNewConsumer = true;
      const count = await this.prisma.consumer.count();
      const consumerCode = formatBusinessCode('CON', count + 1, true);
      const passwordHash = await bcrypt.hash('Solar@123', 10);

      consumer = await this.prisma.consumer.create({
        data: {
          consumerCode,
          name: lead.consumerName,
          mobile: lead.mobile,
          email: lead.email,
          passwordHash,
          state: dto.state,
          district: dto.district,
          city: lead.city,
          pinCode: dto.pinCode,
          fullAddress: dto.fullAddress,
          consumerType: lead.consumerType,
          solarRequirementKw: lead.estimatedKw,
          branchId: lead.branchId,
          assignedEmployeeId: lead.assignedToId ?? actor.sub,
          ...(dto.discom && dto.connectionNo
            ? {
                electricityDetails: {
                  create: {
                    discom: dto.discom,
                    connectionNo: dto.connectionNo.trim().toUpperCase(),
                    connectionType: lead.estimatedKw >= 5 ? 'THREE_PHASE' : 'SINGLE_PHASE',
                    monthlyUnitsKwh: Math.round((lead.monthlyBill || 3000) / 8),
                    averageBillAmount: lead.monthlyBill || 3000,
                    sanctionedLoadKw: Math.max(lead.estimatedKw || 3, 2),
                  },
                },
              }
            : {}),
        },
      });
    }

    const projCount = await this.prisma.project.count();
    const projectCode = formatBusinessCode('PRJ', projCount + 1, true);
    const project = await this.prisma.project.create({
      data: {
        projectCode,
        title: dto.projectTitle || `${consumer.name} — ${lead.estimatedKw || 3} kW Solar System`,
        consumerId: consumer.id,
        branchId: lead.branchId,
        assignedManagerId: actor.sub,
        status: 'REGISTERED',
        systemType: dto.systemType || 'ON_GRID',
        capacityKw: lead.estimatedKw || 3,
      },
    });

    await this.prisma.lead.update({
      where: { id: lead.id },
      data: { consumerId: consumer.id, status: 'WON' },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CONVERT_LEAD',
      entityType: 'Project',
      entityId: project.id,
      details: { leadCode: lead.leadCode, consumerCode: consumer.consumerCode, createdNewConsumer },
    });

    return { consumer, project, reusedExistingConsumer: !createdNewConsumer };
  }

  async getById(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true } },
        assignedTo: { select: { id: true, name: true, role: true } },
        followUps: {
          include: { employee: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async addFollowUp(leadId: string, dto: CreateLeadFollowUpDto, actor: AuthenticatedUser) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');

    const followUp = await this.prisma.leadFollowUp.create({
      data: {
        leadId,
        employeeId: actor.sub,
        channel: dto.channel || 'PHONE',
        outcome: dto.outcome,
        notes: dto.notes,
        nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null,
      },
      include: { employee: { select: { id: true, name: true } } },
    });

    if (dto.nextFollowUpAt) {
      await this.prisma.lead.update({
        where: { id: leadId },
        data: { nextFollowUpAt: new Date(dto.nextFollowUpAt) },
      });
    }

    return followUp;
  }

  async listFollowUps(leadId: string) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new NotFoundException('Lead not found');
    return this.prisma.leadFollowUp.findMany({
      where: { leadId },
      include: { employee: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAnalytics() {
    const leads = await this.prisma.lead.findMany();
    const byStatus: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    const bySource: Record<string, number> = {};
    let totalScore = 0;

    for (const l of leads) {
      byStatus[l.status] = (byStatus[l.status] || 0) + 1;
      byCategory[l.aiCategory] = (byCategory[l.aiCategory] || 0) + 1;
      bySource[l.source] = (bySource[l.source] || 0) + 1;
      totalScore += l.aiScore;
    }

    const wonCount = byStatus['WON'] || 0;
    return {
      totalLeads: leads.length,
      wonCount,
      conversionRatePercent: leads.length > 0 ? Number(((wonCount / leads.length) * 100).toFixed(1)) : 0,
      averageAiScore: leads.length > 0 ? Math.round(totalScore / leads.length) : 0,
      byStatus,
      byCategory,
      bySource,
    };
  }
}
