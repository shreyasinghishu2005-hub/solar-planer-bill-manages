import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      totalConsumers,
      activeConsumers,
      projects,
      leads,
      payments,
      expenses,
      tickets,
      stocks,
      recentNotifications,
      subsidies,
    ] = await Promise.all([
      this.prisma.consumer.count(),
      this.prisma.consumer.count({ where: { status: 'ACTIVE' } }),
      this.prisma.project.findMany({ select: { status: true, capacityKw: true, totalContractValue: true } }),
      this.prisma.lead.findMany({ select: { status: true } }),
      this.prisma.payment.findMany({ where: { status: 'PAID' }, select: { amount: true } }),
      this.prisma.expense.findMany({ select: { amount: true } }),
      this.prisma.serviceTicket.findMany({ select: { status: true, priority: true } }),
      this.prisma.inventoryStock.findMany({ include: { product: { select: { reorderLevel: true } } } }),
      this.prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      this.prisma.subsidyApplication.count(),
    ]);

    const liveProjects = projects.filter((p) => p.status !== 'AFTER_SALES').length;
    const completedProjects = projects.filter((p) => p.status === 'AFTER_SALES').length;
    const totalCapacityKw = Number(projects.reduce((s, p) => s + p.capacityKw, 0).toFixed(2));
    const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalContracted = projects.reduce((s, p) => s + p.totalContractValue, 0);
    const openTickets = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
    const lowStockAlerts = stocks.filter((s) => s.availableQuantity <= s.product.reorderLevel).length;

    const workflowPipeline: Record<string, number> = {};
    for (const p of projects) {
      workflowPipeline[p.status] = (workflowPipeline[p.status] || 0) + 1;
    }

    return {
      cards: {
        consumers: { total: totalConsumers, active: activeConsumers },
        projects: { total: projects.length, live: liveProjects, completed: completedProjects, totalCapacityKw },
        finance: {
          revenue: totalRevenue,
          expenses: totalExpenses,
          profit: totalRevenue - totalExpenses,
          pendingReceivables: Math.max(0, totalContracted - totalRevenue),
        },
        service: {
          openComplaints: openTickets,
          totalTickets: tickets.length,
          lowStockAlerts,
          subsidyApplications: subsidies,
        },
      },
      leadsCount: leads.length,
      workflowPipeline,
      recentNotifications,
    };
  }

  async getFullAnalytics() {
    const [consumers, projects, payments, expenses, stocks, movements, tickets, amcs, genLogs] =
      await Promise.all([
        this.prisma.consumer.findMany({ select: { consumerType: true, status: true, createdAt: true } }),
        this.prisma.project.findMany({ select: { status: true, systemType: true, capacityKw: true, totalContractValue: true } }),
        this.prisma.payment.findMany({ select: { amount: true, status: true, paymentType: true } }),
        this.prisma.expense.findMany({ select: { amount: true, category: true } }),
        this.prisma.inventoryStock.findMany({ include: { product: true } }),
        this.prisma.stockMovement.findMany({ select: { movementType: true, quantity: true } }),
        this.prisma.serviceTicket.findMany({ select: { status: true, category: true, priority: true } }),
        this.prisma.amcContract.findMany({ select: { status: true, annualFee: true } }),
        this.prisma.solarGenerationLog.findMany({ select: { dailyEnergyKwh: true, monthlyEnergyKwh: true } }),
      ]);

    const paidRevenue = payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);
    const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
    const totalContract = projects.reduce((s, p) => s + p.totalContractValue, 0);

    return {
      consumerReports: {
        total: consumers.length,
        active: consumers.filter((c) => c.status === 'ACTIVE').length,
        inactive: consumers.filter((c) => c.status === 'INACTIVE').length,
        byType: consumers.reduce<Record<string, number>>((acc, c) => {
          acc[c.consumerType] = (acc[c.consumerType] || 0) + 1;
          return acc;
        }, {}),
      },
      projectReports: {
        total: projects.length,
        pending: projects.filter((p) => ['LEAD', 'REGISTERED', 'SITE_SURVEY', 'SOLAR_PLANNING', 'QUOTATION'].includes(p.status)).length,
        ongoing: projects.filter((p) => ['ORDER_CONFIRMED', 'INSTALLATION', 'COMMISSIONING'].includes(p.status)).length,
        completed: projects.filter((p) => p.status === 'AFTER_SALES').length,
      },
      financialReports: {
        revenue: paidRevenue,
        expenses: totalExp,
        profit: paidRevenue - totalExp,
        pendingPayments: Math.max(0, totalContract - paidRevenue),
      },
      solarReports: {
        installedCapacityKw: Number(
          projects
            .filter((p) => ['INSTALLATION', 'COMMISSIONING', 'AFTER_SALES'].includes(p.status))
            .reduce((s, p) => s + p.capacityKw, 0)
            .toFixed(2),
        ),
        plannedCapacityKw: Number(projects.reduce((s, p) => s + p.capacityKw, 0).toFixed(2)),
        recordedDailyEnergyKwh: Number(genLogs.reduce((s, g) => s + g.dailyEnergyKwh, 0).toFixed(1)),
      },
      inventoryReports: {
        totalStockUnits: stocks.reduce((s, st) => s + st.availableQuantity, 0),
        reservedUnits: stocks.reduce((s, st) => s + st.reservedQuantity, 0),
        lowStockItems: stocks.filter((st) => st.availableQuantity <= st.product.reorderLevel).length,
        totalConsumedOrIssued: movements
          .filter((m) => m.movementType === 'PROJECT_ALLOCATION' || m.movementType === 'STOCK_OUT')
          .reduce((s, m) => s + m.quantity, 0),
      },
      serviceReports: {
        openComplaints: tickets.filter((t) => t.status === 'OPEN' || t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS').length,
        resolvedTickets: tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length,
        activeAmcCount: amcs.filter((a) => a.status === 'ACTIVE').length,
        amcAnnualValue: amcs.reduce((s, a) => s + a.annualFee, 0),
      },
    };
  }
}
