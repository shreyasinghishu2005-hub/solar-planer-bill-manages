import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { CreateQuotationDto, QuotationDecisionDto } from './quotations.dto';

@Injectable()
export class QuotationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  list(projectId?: string, status?: string) {
    return this.prisma.quotation.findMany({
      where: {
        ...(projectId ? { projectId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        project: { select: { id: true, projectCode: true, title: true } },
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true } },
        order: { select: { id: true, orderCode: true, contractStatus: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { version: 'desc' }],
    });
  }

  async getById(id: string) {
    const q = await this.prisma.quotation.findFirst({
      where: { OR: [{ id }, { quotationCode: id }] },
      include: {
        project: true,
        consumer: true,
        design: true,
        order: true,
      },
    });
    if (!q) throw new NotFoundException('Quotation not found');
    return q;
  }

  async create(dto: CreateQuotationDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { consumer: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const gstRate = dto.gstRatePercent ?? 13.8;
    const preTax = dto.subtotalEquipment + dto.installationCharge + dto.transportCharge;
    const gstAmount = Number(((preTax * gstRate) / 100).toFixed(2));
    const totalProjectCost = Number((preTax + gstAmount).toFixed(2));
    const estimatedSubsidy = dto.estimatedSubsidy ?? 0;
    const netCostAfterSubsidy = Math.max(0, Number((totalProjectCost - estimatedSubsidy).toFixed(2)));
    const remainingAmount = Math.max(0, Number((totalProjectCost - dto.advanceAmount).toFixed(2)));

    const versionCount = await this.prisma.quotation.count({ where: { projectId: project.id } });
    const totalCount = await this.prisma.quotation.count();
    const quotationCode = formatBusinessCode('QT', totalCount + 1, true);

    const quotation = await this.prisma.quotation.create({
      data: {
        quotationCode,
        projectId: project.id,
        consumerId: project.consumerId,
        designId: dto.designId ?? null,
        version: versionCount + 1,
        status: dto.status ?? 'SENT',
        panelBrand: dto.panelBrand,
        panelSpecs: dto.panelSpecs,
        panelWattageWp: dto.panelWattageWp,
        panelQuantity: dto.panelQuantity,
        inverterBrand: dto.inverterBrand,
        inverterCapacityKw: dto.inverterCapacityKw,
        batteryDetails: dto.batteryDetails,
        mountingStructure: dto.mountingStructure,
        cablesAndProtection: dto.cablesAndProtection,
        subtotalEquipment: dto.subtotalEquipment,
        installationCharge: dto.installationCharge,
        transportCharge: dto.transportCharge,
        gstRatePercent: gstRate,
        gstAmount,
        estimatedSubsidy,
        totalProjectCost,
        netCostAfterSubsidy,
        advanceAmount: dto.advanceAmount,
        remainingAmount,
        validUntil: new Date(dto.validUntil),
        termsAndConditions: dto.termsAndConditions,
        createdById: actor.sub,
      },
      include: { consumer: true, project: true },
    });

    await this.prisma.project.update({
      where: { id: project.id },
      data: { status: 'QUOTATION', totalContractValue: totalProjectCost },
    });

    await this.automation.trigger({
      eventType: 'QUOTATION_GENERATED',
      recipientType: 'CONSUMER',
      recipientId: project.consumerId,
      recipientRole: 'CONSUMER',
      title: `Quotation ${quotation.quotationCode} (v${quotation.version}) Generated`,
      message: `Solar proposal for ${project.title}: Total ₹${totalProjectCost.toLocaleString('en-IN')} (Est. Subsidy ₹${estimatedSubsidy.toLocaleString('en-IN')}).`,
      consumerId: project.consumerId,
      employeeId: actor.sub,
      channel: 'WHATSAPP',
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CREATE_QUOTATION',
      entityType: 'Quotation',
      entityId: quotation.id,
      details: { quotationCode: quotation.quotationCode, version: quotation.version, totalProjectCost },
    });

    return quotation;
  }

  async recordDecision(id: string, dto: QuotationDecisionDto, actor: AuthenticatedUser) {
    const quotation = await this.prisma.quotation.findUnique({ where: { id } });
    if (!quotation) throw new NotFoundException('Quotation not found');
    if (quotation.status === 'CONVERTED') {
      throw new BadRequestException('Quotation is already converted into an order');
    }
    if (actor.actorType === 'CONSUMER' && quotation.consumerId !== actor.sub) {
      throw new BadRequestException('Consumers may only approve/reject their own quotations');
    }

    const updated = await this.prisma.quotation.update({
      where: { id },
      data: {
        status: dto.decision,
        consumerDecisionAt: new Date(),
        consumerDecisionNote: dto.note || `Digitally ${dto.decision.toLowerCase()} by ${actor.name}`,
      },
    });

    await this.auditLog.record({
      actorType: actor.actorType,
      actorId: actor.sub,
      actorEmail: actor.email,
      action: `QUOTATION_${dto.decision}`,
      entityType: 'Quotation',
      entityId: id,
      details: { quotationCode: quotation.quotationCode },
    });

    return updated;
  }

  async convertToOrder(id: string, actor: AuthenticatedUser) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: { order: true, project: true },
    });
    if (!quotation) throw new NotFoundException('Quotation not found');
    if (quotation.order) throw new ConflictException('Order already created for this quotation');
    if (quotation.status !== 'APPROVED') {
      throw new BadRequestException('Only an APPROVED quotation can be converted into an order');
    }

    const orderCount = await this.prisma.order.count();
    const orderCode = formatBusinessCode('ORD', orderCount + 1, true);

    const order = await this.prisma.order.create({
      data: {
        orderCode,
        projectId: quotation.projectId,
        consumerId: quotation.consumerId,
        quotationId: quotation.id,
        contractStatus: 'CONFIRMED',
        contractAmount: quotation.totalProjectCost,
        advanceRequired: quotation.advanceAmount,
        advancePaid: 0,
        contractNotes: `Converted from ${quotation.quotationCode} v${quotation.version}`,
      },
    });

    await this.prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: 'CONVERTED' },
    });

    await this.prisma.project.update({
      where: { id: quotation.projectId },
      data: {
        status: 'ORDER_CONFIRMED',
        totalContractValue: quotation.totalProjectCost,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'CONVERT_QUOTATION_TO_ORDER',
      entityType: 'Order',
      entityId: order.id,
      details: { orderCode, quotationCode: quotation.quotationCode },
    });

    return order;
  }

  async renderPrintableHtml(id: string): Promise<string> {
    const q = await this.getById(id);
    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Solar Quotation ${q.quotationCode}</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 840px; margin: auto; }
  .header { display: flex; justify-content: space-between; border-bottom: 3px solid #0ea5e9; padding-bottom: 12px; }
  h1 { margin: 0; color: #0369a1; font-size: 22px; }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 9px; text-align: left; font-size: 13px; }
  th { background: #f1f5f9; }
  .totals { text-align: right; font-weight: bold; }
</style></head>
<body>
  <div class="header">
    <div>
      <h1>Solar Planner — Official Quotation</h1>
      <p>Code: <strong>${q.quotationCode}</strong> (Version ${q.version}) | Status: ${q.status}</p>
    </div>
    <div>
      <p><strong>Consumer:</strong> ${q.consumer.name} (${q.consumer.consumerCode})</p>
      <p><strong>Valid Until:</strong> ${q.validUntil.toISOString().slice(0, 10)}</p>
    </div>
  </div>
  <table>
    <thead><tr><th>Component</th><th>Specification</th></tr></thead>
    <tbody>
      <tr><td>Solar Modules</td><td>${q.panelBrand} — ${q.panelSpecs} (${q.panelWattageWp} Wp × ${q.panelQuantity} Nos)</td></tr>
      <tr><td>Solar Inverter</td><td>${q.inverterBrand} (${q.inverterCapacityKw} kW)</td></tr>
      <tr><td>Battery Bank</td><td>${q.batteryDetails || 'Not applicable (On-Grid)'}</td></tr>
      <tr><td>Mounting Structure</td><td>${q.mountingStructure}</td></tr>
      <tr><td>DC/AC Cabling & Protection</td><td>${q.cablesAndProtection}</td></tr>
    </tbody>
  </table>
  <table>
    <tbody>
      <tr><td>Equipment Subtotal</td><td class="totals">₹${q.subtotalEquipment.toLocaleString('en-IN')}</td></tr>
      <tr><td>Installation & Engineering</td><td class="totals">₹${q.installationCharge.toLocaleString('en-IN')}</td></tr>
      <tr><td>Transportation & Logistics</td><td class="totals">₹${q.transportCharge.toLocaleString('en-IN')}</td></tr>
      <tr><td>GST (${q.gstRatePercent}%)</td><td class="totals">₹${q.gstAmount.toLocaleString('en-IN')}</td></tr>
      <tr><td><strong>Total Project Cost</strong></td><td class="totals">₹${q.totalProjectCost.toLocaleString('en-IN')}</td></tr>
      <tr><td>Estimated Govt. Subsidy</td><td class="totals">- ₹${q.estimatedSubsidy.toLocaleString('en-IN')}</td></tr>
      <tr><td><strong>Net Effective Cost</strong></td><td class="totals">₹${q.netCostAfterSubsidy.toLocaleString('en-IN')}</td></tr>
      <tr><td>Advance Required / Balance</td><td class="totals">₹${q.advanceAmount.toLocaleString('en-IN')} / ₹${q.remainingAmount.toLocaleString('en-IN')}</td></tr>
    </tbody>
  </table>
  <p><strong>Terms & Conditions:</strong> ${q.termsAndConditions}</p>
</body></html>`;
  }
}
