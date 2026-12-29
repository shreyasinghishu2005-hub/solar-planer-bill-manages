import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogService } from '../../common/services/audit-log.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UpdateOrderStatusDto } from './orders.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  list() {
    return this.prisma.order.findMany({
      include: {
        consumer: { select: { id: true, consumerCode: true, name: true, mobile: true } },
        project: { select: { id: true, projectCode: true, title: true, status: true } },
        quotation: { select: { id: true, quotationCode: true, version: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto, actor: AuthenticatedUser) {
    const existing = await this.prisma.order.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Order not found');

    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        contractStatus: dto.contractStatus,
        contractNotes: dto.contractNotes ?? existing.contractNotes,
      },
    });

    await this.auditLog.record({
      actorType: 'EMPLOYEE',
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'Order',
      entityId: id,
      details: { orderCode: existing.orderCode, contractStatus: dto.contractStatus },
    });

    return updated;
  }
}
