import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateExpenseDto, CreateRefundDto, RecordPaymentDto } from './finance.dto';
import { FinanceService } from './finance.service';

@Controller('finance')
export class FinanceController {
  constructor(private readonly service: FinanceService) {}

  @Get('summary')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER)
  summary() {
    return this.service.getSummary();
  }

  @Post('payments')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  recordPayment(@Body() dto: RecordPaymentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordPayment(dto, user);
  }

  @Post('payments/flag-overdue')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  flagOverdue(@CurrentUser() user: AuthenticatedUser) {
    return this.service.flagOverduePayments(user);
  }

  @Post('expenses')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.PROJECT_MANAGER)
  recordExpense(@Body() dto: CreateExpenseDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordExpense(dto, user);
  }

  @Post('refunds')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  recordRefund(@Body() dto: CreateRefundDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordRefund(dto, user);
  }

  @Get('invoices/:id/html')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async invoiceHtml(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderInvoiceHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }
}
