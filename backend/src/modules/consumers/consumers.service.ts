import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { StorageService } from '../../common/services/storage.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { CreateCommunicationDto, CreateConsumerDto, UpdateConsumerDto } from './consumers.dto';

@Injectable()
export class ConsumersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly storage: StorageService,
  ) {}

  async findDuplicate(mobile?: string, email?: string, connectionNo?: string) {
    const cleanMobile = mobile?.trim();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanConn = connectionNo?.trim().toUpperCase();

    if (cleanMobile || cleanEmail) {
      const match = await this.prisma.consumer.findFirst({
        where: {
          OR: [
            ...(cleanMobile ? [{ mobile: cleanMobile }] : []),
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
        select: { id: true, consumerCode: true, name: true, mobile: true, email: true },
      });
      if (match) {
        return { duplicate: true, matchedBy: cleanMobile === match.mobile ? 'mobile' : 'email', consumer: match };
      }
    }

    if (cleanConn) {
      const elec = await this.prisma.electricityDetail.findUnique({
        where: { connectionNo: cleanConn },
        include: {
          consumer: { select: { id: true, consumerCode: true, name: true, mobile: true, email: true } },
        },
      });
      if (elec) {
        return { duplicate: true, matchedBy: 'connectionNo', consumer: elec.consumer };
      }
    }

    return { duplicate: false, consumer: null };
  }

  async list(search?: string, consumerType?: string, status?: string) {
    const q = search?.trim();
    return this.prisma.consumer.findMany({
      where: {
        ...(consumerType ? { consumerType } : {}),
        ...(status ? { status } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { mobile: { contains: q } },
                { consumerCode: { contains: q } },
                { email: { contains: q } },
                { electricityDetails: { some: { connectionNo: { contains: q } } } },
              ],
            }
          : {}),
      },
      include: {
        branch: { select: { id: true, code: true, name: true } },
        assignedEmployee: { select: { id: true, name: true, role: true } },
        electricityDetails: true,
        _count: { select: { projects: true, quotations: true, serviceTickets: true, documents: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateConsumerDto, actor: AuthenticatedUser) {
    const duplicateCheck = await this.findDuplicate(dto.mobile, dto.email, dto.electricity?.connectionNo);
    if (duplicateCheck.duplicate && duplicateCheck.consumer) {
      throw new ConflictException({
        message: `Duplicate consumer prevented (matched by ${duplicateCheck.matchedBy}): ${duplicateCheck.consumer.consumerCode}`,
        duplicateConsumer: duplicateCheck.consumer,
      });
    }

    const branchId =
      dto.branchId ||
      actor.branchId ||
      (await this.prisma.branch.findFirst({ select: { id: true } }))?.id;
    if (!branchId) throw new NotFoundException('No branch available');

    const count = await this.prisma.consumer.count();
    const consumerCode = formatBusinessCode('CON', count + 1);
    const defaultPasswordHash = await bcrypt.hash('Solar@123', 10);

    const created = await this.prisma.consumer.create({
      data: {
        consumerCode,
        name: dto.name.trim(),
        mobile: dto.mobile.trim(),
        email: dto.email?.trim().toLowerCase(),
        passwordHash: defaultPasswordHash,
        state: dto.state.trim(),
        district: dto.district.trim(),
        city: dto.city.trim(),
        pinCode: dto.pinCode.trim(),
        fullAddress: dto.fullAddress.trim(),
        consumerType: dto.consumerType,
        solarRequirementKw: dto.solarRequirementKw ?? 0,
        mountingPreference: dto.mountingPreference ?? 'ROOFTOP',
        roofAreaSqFt: dto.roofAreaSqFt ?? 0,
        roofType: dto.roofType ?? 'RCC',
        ownershipType: dto.ownershipType ?? 'OWNED',
        estimatedBudget: dto.estimatedBudget ?? 0,
        branchId,
        assignedEmployeeId: dto.assignedEmployeeId ?? actor.sub,
        consentAccepted: dto.consentAccepted ?? true,
        ...(dto.electricity
          ? {
              electricityDetails: {
                create: {
                  discom: dto.electricity.discom.trim(),
                  connectionNo: dto.electricity.connectionNo.trim().toUpperCase(),
                  connectionType: dto.electricity.connectionType,
                  monthlyUnitsKwh: dto.electricity.monthlyUnitsKwh,
                  averageBillAmount: dto.electricity.averageBillAmount,
                  sanctionedLoadKw: dto.electricity.sanctionedLoadKw,
                  tariffPerUnit:
                    dto.electricity.monthlyUnitsKwh > 0
                      ? Number((dto.electricity.averageBillAmount / dto.electricity.monthlyUnitsKwh).toFixed(2))
                      : 8.0,
                },
              },
            }
          : {}),
      },
      include: { electricityDetails: true, branch: true },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_CONSUMER',
      entityType: 'Consumer',
      entityId: created.id,
      details: { consumerCode: created.consumerCode, mobile: created.mobile },
    });

    return created;
  }

  async getFullProfile(id: string) {
    const consumer = await this.prisma.consumer.findFirst({
      where: { OR: [{ id }, { consumerCode: id }] },
      include: {
        branch: true,
        assignedEmployee: { select: { id: true, name: true, email: true, role: true } },
        electricityDetails: true,
        leads: { orderBy: { createdAt: 'desc' } },
        communicationLogs: {
          include: { employee: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        documents: { orderBy: { createdAt: 'desc' } },
        projects: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignedManager: { select: { id: true, name: true } },
            siteSurveys: { orderBy: { createdAt: 'desc' } },
            solarDesigns: { orderBy: { version: 'desc' } },
            quotations: { orderBy: { version: 'desc' } },
            orders: true,
            installation: true,
            payments: { orderBy: { createdAt: 'desc' } },
            invoices: { orderBy: { issuedAt: 'desc' } },
            expenses: true,
            subsidyApplications: { include: { scheme: true } },
          },
        },
        serviceTickets: {
          include: { assignedTechnician: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        warranties: true,
        amcContracts: true,
        generationLogs: { orderBy: { recordedAt: 'desc' }, take: 15 },
      },
    });

    if (!consumer) throw new NotFoundException('Consumer record not found');

    // Assemble unified chronological timeline across CRM, engineering, finance & service
    const timeline: Array<{ timestamp: Date; module: string; title: string; detail: string }> = [
      {
        timestamp: consumer.createdAt,
        module: 'CONSUMER',
        title: `Consumer Registered (${consumer.consumerCode})`,
        detail: `${consumer.consumerType} profile created in ${consumer.city}, ${consumer.state}`,
      },
    ];

    for (const p of consumer.projects) {
      timeline.push({
        timestamp: p.createdAt,
        module: 'PROJECT',
        title: `Project ${p.projectCode} (${p.status})`,
        detail: `${p.title} — ${p.capacityKw} kW ${p.systemType}`,
      });
      for (const q of p.quotations) {
        timeline.push({
          timestamp: q.createdAt,
          module: 'QUOTATION',
          title: `Quotation ${q.quotationCode} v${q.version} (${q.status})`,
          detail: `Total ₹${q.totalProjectCost.toLocaleString('en-IN')}`,
        });
      }
      for (const pay of p.payments) {
        timeline.push({
          timestamp: pay.createdAt,
          module: 'PAYMENT',
          title: `Payment ${pay.paymentCode} (${pay.paymentType})`,
          detail: `₹${pay.amount.toLocaleString('en-IN')} via ${pay.paymentMethod} [${pay.status}]`,
        });
      }
    }

    for (const c of consumer.communicationLogs) {
      timeline.push({
        timestamp: c.createdAt,
        module: 'COMMUNICATION',
        title: `${c.channel} (${c.direction}): ${c.subject}`,
        detail: c.message,
      });
    }

    for (const t of consumer.serviceTickets) {
      timeline.push({
        timestamp: t.createdAt,
        module: 'SERVICE',
        title: `Ticket ${t.ticketNumber} (${t.status})`,
        detail: `${t.category} — ${t.description}`,
      });
    }

    timeline.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const { passwordHash: _hidden, ...safeConsumer } = consumer;
    return { ...safeConsumer, timeline };
  }

  async update(id: string, dto: UpdateConsumerDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.consumer.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Consumer not found');

    const updated = await this.prisma.consumer.update({
      where: { id },
      data: {
        name: dto.name,
        email: dto.email?.toLowerCase(),
        city: dto.city,
        fullAddress: dto.fullAddress,
        solarRequirementKw: dto.solarRequirementKw,
        roofAreaSqFt: dto.roofAreaSqFt,
        estimatedBudget: dto.estimatedBudget,
        status: dto.status,
        assignedEmployeeId: dto.assignedEmployeeId,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_CONSUMER',
      entityType: 'Consumer',
      entityId: id,
    });

    return updated;
  }

  async addCommunication(consumerId: string, dto: CreateCommunicationDto, actor: AuthenticatedUser) {
    const consumer = await this.prisma.consumer.findUnique({ where: { id: consumerId } });
    if (!consumer) throw new NotFoundException('Consumer not found');

    return this.prisma.communicationLog.create({
      data: {
        consumerId,
        employeeId: actor.sub,
        channel: dto.channel,
        direction: dto.direction,
        subject: dto.subject,
        message: dto.message,
      },
    });
  }

  async uploadDocument(
    consumerId: string,
    file: Express.Multer.File,
    documentType: string,
    projectId: string | undefined,
    actor: AuthenticatedUser,
  ) {
    const consumer = await this.prisma.consumer.findUnique({ where: { id: consumerId } });
    if (!consumer) throw new NotFoundException('Consumer not found');

    const saved = this.storage.saveBuffer(`documents/${consumer.consumerCode}`, file.originalname, file.buffer);
    const count = await this.prisma.document.count();

    const doc = await this.prisma.document.create({
      data: {
        documentCode: formatBusinessCode('DOC', count + 1, true),
        consumerId,
        projectId: projectId || null,
        documentType: documentType || 'ELECTRICITY_BILL',
        fileName: saved.safeName,
        mimeType: file.mimetype || 'application/octet-stream',
        fileSize: file.size,
        storagePath: saved.storagePath,
        uploadedById: actor.actorType === 'EMPLOYEE' ? actor.sub : null,
      },
    });

    await this.auditLog.record({
      actorType: actor.actorType,
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPLOAD_DOCUMENT',
      entityType: 'Document',
      entityId: doc.id,
      details: { consumerCode: consumer.consumerCode, documentType: doc.documentType, fileName: doc.fileName },
    });

    return doc;
  }

  async getDocumentForDownload(docId: string) {
    const doc = await this.prisma.document.findUnique({ where: { id: docId } });
    if (!doc) throw new NotFoundException('Document record not found');
    const absolutePath = this.storage.resolveSafeFile(doc.storagePath);
    return { doc, absolutePath };
  }

  async exportCsv(): Promise<string> {
    const consumers = await this.prisma.consumer.findMany({
      include: { electricityDetails: true, _count: { select: { projects: true } } },
      orderBy: { createdAt: 'asc' },
    });
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Consumer ID',
      'Name',
      'Mobile',
      'Email',
      'Type',
      'City',
      'State',
      'DISCOM',
      'Connection No',
      'Monthly Units (kWh)',
      'Avg Bill (INR)',
      'Solar Req (kW)',
      'Payment Status',
      'Projects Count',
    ];
    const rows = consumers.map((c) => {
      const elec = c.electricityDetails[0];
      return [
        c.consumerCode,
        c.name,
        c.mobile,
        c.email || '',
        c.consumerType,
        c.city,
        c.state,
        elec?.discom || '',
        elec?.connectionNo || '',
        elec?.monthlyUnitsKwh ?? '',
        elec?.averageBillAmount ?? '',
        c.solarRequirementKw,
        c.paymentStatus,
        c._count.projects,
      ]
        .map(escape)
        .join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  async exportDossierHtml(id: string): Promise<string> {
    const profile = await this.getFullProfile(id);
    const elec = profile.electricityDetails[0];
    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Consumer Dossier - ${profile.consumerCode}</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 900px; margin: auto; }
  h1 { color: #0369a1; border-bottom: 2px solid #0ea5e9; padding-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
  th { background: #f1f5f9; }
</style></head>
<body>
  <h1>Solar Planner — Consumer Profile (${profile.consumerCode})</h1>
  <p><strong>Name:</strong> ${profile.name} | <strong>Mobile:</strong> ${profile.mobile} | <strong>Type:</strong> ${profile.consumerType}</p>
  <p><strong>Address:</strong> ${profile.fullAddress}, ${profile.city}, ${profile.district}, ${profile.state} - ${profile.pinCode}</p>
  <p><strong>DISCOM:</strong> ${elec?.discom ?? 'N/A'} | <strong>Connection No:</strong> ${elec?.connectionNo ?? 'N/A'} | <strong>Usage:</strong> ${elec?.monthlyUnitsKwh ?? 0} kWh/mo (₹${elec?.averageBillAmount ?? 0})</p>
  <h2>Projects (${profile.projects.length})</h2>
  <table><thead><tr><th>Project ID</th><th>Title</th><th>Type</th><th>Capacity</th><th>Contract</th><th>Status</th></tr></thead>
  <tbody>${profile.projects
    .map(
      (p) =>
        `<tr><td>${p.projectCode}</td><td>${p.title}</td><td>${p.systemType}</td><td>${p.capacityKw} kW</td><td>₹${p.totalContractValue.toLocaleString('en-IN')}</td><td>${p.status}</td></tr>`,
    )
    .join('')}</tbody></table>
</body></html>`;
  }
}
