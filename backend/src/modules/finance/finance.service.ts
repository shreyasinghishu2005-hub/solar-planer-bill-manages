import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AutomationService } from '../../common/services/automation.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { formatBusinessCode } from '../../common/utils/id-generator.util';
import { CreateExpenseDto, CreateRefundDto, RecordPaymentDto } from './finance.dto';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly automation: AutomationService,
  ) {}

  /**
   * Recomputes automatic payment status (UNPAID / PARTIALLY_PAID / PAID / OVERDUE / REFUNDED)
   * on both the Project and parent Consumer record.
   */
  async recalculatePaymentStatus(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { payments: true, refunds: true },
    });
    if (!project) return;

    const totalPaid = project.payments
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + p.amount, 0);
    const totalRefunded = project.refunds.reduce((sum, r) => sum + r.amount, 0);
    const hasOverdue = project.payments.some((p) => p.status === 'OVERDUE');

    let status = 'UNPAID';
    if (totalPaid > 0 && totalRefunded >= totalPaid) {
      status = 'REFUNDED';
    } else if (project.totalContractValue > 0 && totalPaid - totalRefunded >= project.totalContractValue) {
      status = 'PAID';
    } else if (hasOverdue) {
      status = 'OVERDUE';
    } else if (totalPaid > 0) {
      status = 'PARTIALLY_PAID';
    }

    await this.prisma.project.update({ where: { id: projectId }, data: { paymentStatus: status } });

    const consumerProjects = await this.prisma.project.findMany({
      where: { consumerId: project.consumerId },
    });
    const anyOverdue = consumerProjects.some((p) => p.paymentStatus === 'OVERDUE');
    const allPaid =
      consumerProjects.length > 0 && consumerProjects.every((p) => p.paymentStatus === 'PAID');
    const anyPaid = consumerProjects.some(
      (p) => p.paymentStatus === 'PAID' || p.paymentStatus === 'PARTIALLY_PAID',
    );
    const allRefunded =
      consumerProjects.length > 0 && consumerProjects.every((p) => p.paymentStatus === 'REFUNDED');

    const consumerStatus = allRefunded
      ? 'REFUNDED'
      : anyOverdue
        ? 'OVERDUE'
        : allPaid
          ? 'PAID'
          : anyPaid
            ? 'PARTIALLY_PAID'
            : 'UNPAID';

    await this.prisma.consumer.update({
      where: { id: project.consumerId },
      data: { paymentStatus: consumerStatus },
    });

    return status;
  }

  async getSummary() {
    const [payments, invoices, expenses, refunds, projects] = await Promise.all([
      this.prisma.payment.findMany({
        include: {
          consumer: { select: { consumerCode: true, name: true } },
          project: { select: { projectCode: true, title: true } },
          invoice: { select: { invoiceNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invoice.findMany({
        include: {
          consumer: { select: { consumerCode: true, name: true } },
          project: { select: { projectCode: true, title: true } },
        },
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.expense.findMany({
        include: { project: { select: { projectCode: true, title: true } } },
        orderBy: { expenseDate: 'desc' },
      }),
      this.prisma.refund.findMany({
        include: {
          consumer: { select: { consumerCode: true, name: true } },
          project: { select: { projectCode: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.findMany({
        include: {
          consumer: { select: { consumerCode: true, name: true } },
          payments: true,
          expenses: true,
          refunds: true,
        },
      }),
    ]);

    const totalRevenue = payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalRefunds = refunds.reduce((s, r) => s + r.amount, 0);
    const totalGstCollected = invoices.reduce((s, i) => s + i.gstAmount, 0);
    const totalContracted = projects.reduce((s, p) => s + p.totalContractValue, 0);
    const receivables = Math.max(0, totalContracted - totalRevenue + totalRefunds);

    const projectProfitability = projects.map((p) => {
      const paid = p.payments.filter((x) => x.status === 'PAID').reduce((s, x) => s + x.amount, 0);
      const exp = p.expenses.reduce((s, x) => s + x.amount, 0);
      const ref = p.refunds.reduce((s, x) => s + x.amount, 0);
      const netRevenue = paid - ref;
      return {
        projectId: p.id,
        projectCode: p.projectCode,
        title: p.title,
        consumerName: p.consumer.name,
        contractValue: p.totalContractValue,
        collected: paid,
        expenses: exp,
        refunds: ref,
        netProfit: netRevenue - exp,
        outstanding: Math.max(0, p.totalContractValue - netRevenue),
        paymentStatus: p.paymentStatus,
      };
    });

    return {
      totals: {
        totalRevenue,
        totalExpenses,
        totalRefunds,
        netProfit: totalRevenue - totalRefunds - totalExpenses,
        totalGstCollected: Math.round(totalGstCollected),
        receivables,
      },
      payments,
      invoices,
      expenses,
      refunds,
      projectProfitability,
    };
  }

  async recordPayment(dto: RecordPaymentDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      include: { consumer: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    const payCount = await this.prisma.payment.count();
    const paymentCode = formatBusinessCode('PAY', payCount + 1, true);
    const status = dto.status ?? 'PAID';

    const payment = await this.prisma.payment.create({
      data: {
        paymentCode,
        projectId: project.id,
        consumerId: project.consumerId,
        orderId: dto.orderId ?? null,
        paymentType: dto.paymentType,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        transactionRef: dto.transactionRef || `TXN-${Date.now()}`,
        status,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        paidAt: status === 'PAID' ? new Date() : null,
        recordedById: actor.sub,
        notes: dto.notes,
      },
    });

    let invoice: Awaited<ReturnType<typeof this.prisma.invoice.create>> | null = null;
    if (status === 'PAID') {
      const invCount = await this.prisma.invoice.count();
      const invoiceNumber = formatBusinessCode('INV', invCount + 1, true);
      const subtotal = Number((dto.amount / 1.138).toFixed(2));
      const gstAmount = Number((dto.amount - subtotal).toFixed(2));

      invoice = await this.prisma.invoice.create({
        data: {
          invoiceNumber,
          projectId: project.id,
          consumerId: project.consumerId,
          paymentId: payment.id,
          subtotal,
          gstAmount,
          totalAmount: dto.amount,
          status: 'PAID',
        },
      });

      if (dto.orderId && dto.paymentType === 'ADVANCE') {
        const order = await this.prisma.order.findUnique({ where: { id: dto.orderId } });
        if (order) {
          await this.prisma.order.update({
            where: { id: order.id },
            data: { advancePaid: order.advancePaid + dto.amount, contractStatus: 'CONFIRMED' },
          });
        }
      }

      await this.automation.trigger({
        eventType: 'PAYMENT_RECEIVED',
        recipientType: 'CONSUMER',
        recipientId: project.consumerId,
        recipientRole: 'CONSUMER',
        title: `Payment Receipt ${paymentCode} & Invoice ${invoiceNumber}`,
        message: `Received ₹${dto.amount.toLocaleString('en-IN')} (${dto.paymentType}) for ${project.projectCode}.`,
        consumerId: project.consumerId,
        employeeId: actor.sub,
        channel: 'WHATSAPP',
      });
    }

    const updatedStatus = await this.recalculatePaymentStatus(project.id);

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'RECORD_PAYMENT',
      entityType: 'Payment',
      entityId: payment.id,
      details: { paymentCode, amount: dto.amount, status, projectPaymentStatus: updatedStatus },
    });

    return { payment, invoice, projectPaymentStatus: updatedStatus };
  }

  async flagOverduePayments(actor: AuthenticatedUser) {
    const now = new Date();
    const overduePending = await this.prisma.payment.findMany({
      where: { status: 'PENDING', dueDate: { lt: now } },
      include: { project: true },
    });

    for (const p of overduePending) {
      await this.prisma.payment.update({ where: { id: p.id }, data: { status: 'OVERDUE' } });
      await this.recalculatePaymentStatus(p.projectId);
      await this.automation.trigger({
        eventType: 'PAYMENT_OVERDUE',
        recipientType: 'CONSUMER',
        recipientId: p.consumerId,
        recipientRole: 'CONSUMER',
        title: `Overdue Payment Reminder: ${p.paymentCode}`,
        message: `Installment of ₹${p.amount.toLocaleString('en-IN')} for ${p.project.projectCode} is overdue.`,
        consumerId: p.consumerId,
        employeeId: actor.sub,
        channel: 'WHATSAPP',
      });
    }

    return { flaggedCount: overduePending.length };
  }

  async recordExpense(dto: CreateExpenseDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const expense = await this.prisma.expense.create({
      data: {
        projectId: dto.projectId,
        category: dto.category,
        description: dto.description,
        amount: dto.amount,
        vendorName: dto.vendorName,
        recordedById: actor.sub,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'RECORD_EXPENSE',
      entityType: 'Expense',
      entityId: expense.id,
      details: { projectCode: project.projectCode, amount: dto.amount },
    });

    return expense;
  }

  async recordRefund(dto: CreateRefundDto, actor: AuthenticatedUser) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const count = await this.prisma.refund.count();
    const refund = await this.prisma.refund.create({
      data: {
        projectId: project.id,
        consumerId: project.consumerId,
        paymentId: dto.paymentId ?? null,
        amount: dto.amount,
        reason: dto.reason,
        refundRef: formatBusinessCode('RFD', count + 1, true),
      },
    });

    const projectPaymentStatus = await this.recalculatePaymentStatus(project.id);
    return { refund, projectPaymentStatus };
  }

  async getPaymentById(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: { consumer: true, project: true, invoice: true, refunds: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async verifyPayment(id: string, actor: AuthenticatedUser) {
    const payment = await this.prisma.payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    const updated = await this.prisma.payment.update({
      where: { id },
      data: { status: 'PAID', paidAt: payment.paidAt ?? new Date() },
    });
    const projectPaymentStatus = await this.recalculatePaymentStatus(payment.projectId);
    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'VERIFY_PAYMENT',
      entityType: 'Payment',
      entityId: id,
    });
    return { payment: updated, projectPaymentStatus };
  }

  listPayments() {
    return this.prisma.payment.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true } },
        project: { select: { projectCode: true, title: true } },
        invoice: { select: { id: true, invoiceNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  listInvoices() {
    return this.prisma.invoice.findMany({
      include: {
        consumer: { select: { consumerCode: true, name: true } },
        project: { select: { projectCode: true, title: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  listExpenses() {
    return this.prisma.expense.findMany({
      include: { project: { select: { projectCode: true, title: true } } },
      orderBy: { expenseDate: 'desc' },
    });
  }

  async renderPaymentReceiptHtml(paymentId: string): Promise<string> {
    const pay = await this.getPaymentById(paymentId);
    if (pay.invoice) {
      return this.renderInvoiceHtml(pay.invoice.id);
    }
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Payment Receipt ${pay.paymentCode}</title></head>
<body style="font-family:Arial,sans-serif;padding:32px;max-width:700px;margin:auto">
<h1>Solar Planner — Payment Receipt</h1>
<p><strong>Receipt:</strong> ${pay.paymentCode} | <strong>Status:</strong> ${pay.status}</p>
<p><strong>Consumer:</strong> ${pay.consumer.name} (${pay.consumer.consumerCode})</p>
<p><strong>Project:</strong> ${pay.project.projectCode} — ${pay.project.title}</p>
<p><strong>Amount:</strong> ₹${pay.amount.toLocaleString('en-IN')} (${pay.paymentMethod} · ${pay.transactionRef})</p>
</body></html>`;
  }

  async renderInvoiceHtml(invoiceId: string): Promise<string> {
    const inv = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { consumer: true, project: true, payment: true },
    });
    if (!inv) throw new NotFoundException('Invoice not found');

    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Tax Invoice ${inv.invoiceNumber}</title>
<style>body{font-family:Arial,sans-serif;padding:32px;max-width:780px;margin:auto}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:9px;text-align:left}th{background:#f1f5f9}</style></head>
<body>
<h1>Solar Planner — GST Tax Invoice</h1>
<p><strong>Invoice No:</strong> ${inv.invoiceNumber} | <strong>Date:</strong> ${inv.issuedAt.toISOString().slice(0, 10)} | <strong>Status:</strong> ${inv.status}</p>
<p><strong>Billed To:</strong> ${inv.consumer.name} (${inv.consumer.consumerCode}) — ${inv.consumer.fullAddress}, ${inv.consumer.city}</p>
<p><strong>Project:</strong> ${inv.project.projectCode} (${inv.project.title})</p>
<table>
  <thead><tr><th>Description</th><th>Amount (INR)</th></tr></thead>
  <tbody>
    <tr><td>Solar System Supply & Services (${inv.payment?.paymentType ?? 'MILESTONE'})</td><td>₹${inv.subtotal.toLocaleString('en-IN')}</td></tr>
    <tr><td>Composite Solar GST</td><td>₹${inv.gstAmount.toLocaleString('en-IN')}</td></tr>
    <tr><td><strong>Total Paid</strong></td><td><strong>₹${inv.totalAmount.toLocaleString('en-IN')}</strong></td></tr>
  </tbody>
</table>
</body></html>`;
  }
}
