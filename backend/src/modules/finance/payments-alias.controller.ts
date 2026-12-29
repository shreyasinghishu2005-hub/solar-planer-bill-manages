import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateExpenseDto, CreateRefundDto, RecordPaymentDto } from './finance.dto';
import { FinanceService } from './finance.service';

@Controller()
export class PaymentsAliasController {
  constructor(private readonly service: FinanceService) {}

  @Get('payments')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER)
  listPayments() {
    return this.service.listPayments();
  }

  @Post('payments')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  recordPayment(@Body() dto: RecordPaymentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordPayment(dto, user);
  }

  @Get('payments/:id')
  @Roles(...STAFF_ROLES)
  getPayment(@Param('id') id: string) {
    return this.service.getPaymentById(id);
  }

  @Post('payments/:id/verify')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  verifyPayment(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.verifyPayment(id, user);
  }

  @Post('payments/:id/refund')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  refundPayment(
    @Param('id') id: string,
    @Body() dto: CreateRefundDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordRefund({ ...dto, paymentId: id }, user);
  }

  @Get('payments/:id/receipt')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async receipt(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderPaymentReceiptHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Get('invoices')
  @Roles(...STAFF_ROLES)
  listInvoices() {
    return this.service.listInvoices();
  }

  @Post('invoices')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT)
  generateInvoice(@Body() dto: RecordPaymentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordPayment(dto, user);
  }

  @Get('expenses')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.PROJECT_MANAGER)
  listExpenses() {
    return this.service.listExpenses();
  }

  @Post('expenses')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.PROJECT_MANAGER)
  addExpense(@Body() dto: CreateExpenseDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.recordExpense(dto, user);
  }

  @Get('accounting/reports')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.SALES_MANAGER)
  accountingReports() {
    return this.service.getSummary();
  }
}
