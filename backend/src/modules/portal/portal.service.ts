import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ServiceWarrantyService } from '../service-warranty/service-warranty.service';
import { QuotationsService } from '../quotations/quotations.service';
import { QuotationDecisionDto } from '../quotations/quotations.dto';

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly serviceWarranty: ServiceWarrantyService,
    private readonly quotationsService: QuotationsService,
  ) {}

  async getConsumerDashboard(consumerId: string) {
    const consumer = await this.prisma.consumer.findUnique({
      where: { id: consumerId },
      include: {
        branch: { select: { name: true, city: true, phone: true, email: true } },
        electricityDetails: true,
        projects: {
          orderBy: { createdAt: 'desc' },
          include: {
            installation: true,
            quotations: { orderBy: { version: 'desc' } },
            orders: true,
            payments: { orderBy: { createdAt: 'desc' } },
            invoices: { orderBy: { issuedAt: 'desc' } },
            subsidyApplications: { include: { scheme: true } },
          },
        },
        warranties: { orderBy: { expiryDate: 'asc' } },
        amcContracts: { orderBy: { endDate: 'asc' } },
        serviceTickets: {
          include: { assignedTechnician: { select: { name: true, phone: true } } },
          orderBy: { createdAt: 'desc' },
        },
        generationLogs: { orderBy: { recordedAt: 'desc' }, take: 20 },
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!consumer) throw new NotFoundException('Consumer profile not found');
    const { passwordHash: _hidden, ...safeConsumer } = consumer;
    return safeConsumer;
  }

  async raiseComplaint(
    user: AuthenticatedUser,
    body: { projectId?: string; category: string; priority: string; description: string },
  ) {
    if (body.projectId) {
      const project = await this.prisma.project.findUnique({ where: { id: body.projectId } });
      if (!project || project.consumerId !== user.sub) {
        throw new ForbiddenException('You can only raise tickets for your own projects');
      }
    }
    return this.serviceWarranty.createTicket(
      {
        consumerId: user.sub,
        projectId: body.projectId,
        category: body.category,
        priority: body.priority,
        severity: body.priority === 'CRITICAL' ? 'CRITICAL' : 'MODERATE',
        description: body.description,
      },
      user,
    );
  }

  async decideQuotation(user: AuthenticatedUser, quotationId: string, dto: QuotationDecisionDto) {
    const q = await this.prisma.quotation.findUnique({ where: { id: quotationId } });
    if (!q || q.consumerId !== user.sub) {
      throw new ForbiddenException('You can only respond to your own quotations');
    }
    return this.quotationsService.recordDecision(quotationId, dto, user);
  }
}
