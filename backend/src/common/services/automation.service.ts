import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export type AutomationEventType =
  | 'NEW_ENQUIRY'
  | 'LEAD_ASSIGNED'
  | 'SURVEY_COMPLETED'
  | 'QUOTATION_GENERATED'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_OVERDUE'
  | 'INSTALLATION_SCHEDULED'
  | 'INSTALLATION_COMPLETED'
  | 'WARRANTY_EXPIRING'
  | 'COMPLAINT_RECEIVED'
  | 'LOW_INVENTORY'
  | 'AMC_EXPIRING';

export interface AutomationDispatchInput {
  eventType: AutomationEventType;
  title: string;
  message: string;
  recipientType?: 'EMPLOYEE' | 'CONSUMER' | 'ROLE';
  recipientId?: string;
  recipientRole?: string;
  consumerId?: string;
  leadId?: string;
  employeeId?: string;
  channel?: 'IN_APP' | 'WHATSAPP' | 'EMAIL' | 'SMS';
}

/**
 * Dispatches automated notifications and simulated outbound WhatsApp/Email communication records.
 */
@Injectable()
export class AutomationService {
  constructor(private readonly prisma: PrismaService) {}

  async trigger(input: AutomationDispatchInput) {
    const channel = input.channel ?? 'IN_APP';
    const notification = await this.prisma.notification.create({
      data: {
        recipientType: input.recipientType ?? 'ROLE',
        recipientId: input.recipientId,
        recipientRole: input.recipientRole ?? 'ADMIN',
        title: input.title,
        message: input.message,
        eventType: input.eventType,
        channel,
      },
    });

    if (input.consumerId || input.leadId) {
      await this.prisma.communicationLog.create({
        data: {
          consumerId: input.consumerId,
          leadId: input.leadId,
          employeeId: input.employeeId,
          channel: channel === 'IN_APP' ? 'SYSTEM' : channel,
          direction: 'OUTBOUND',
          subject: input.title,
          message: input.message,
        },
      });
    }

    return notification;
  }

  async listNotifications(recipientRole?: string, limit = 40) {
    return this.prisma.notification.findMany({
      where: recipientRole
        ? { OR: [{ recipientRole }, { recipientRole: 'ADMIN' }] }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }
}
