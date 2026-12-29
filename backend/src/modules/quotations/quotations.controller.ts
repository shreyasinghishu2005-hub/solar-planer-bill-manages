import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateQuotationDto, QuotationDecisionDto } from './quotations.dto';
import { QuotationsService } from './quotations.service';

@Controller('quotations')
export class QuotationsController {
  constructor(private readonly service: QuotationsService) {}

  @Get()
  @Roles(...STAFF_ROLES)
  list(@Query('projectId') projectId?: string, @Query('status') status?: string) {
    return this.service.list(projectId, status);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES)
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }

  @Get(':id/pdf-html')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async getPrintableHtml(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderPrintableHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Get(':id/pdf')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async getPdfAlias(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderPrintableHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Post()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  create(@Body() dto: CreateQuotationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user);
  }

  @Post(':id/decision')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.CONSUMER)
  recordDecision(
    @Param('id') id: string,
    @Body() dto: QuotationDecisionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordDecision(id, dto, user);
  }

  @Post(':id/approve')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.CONSUMER)
  approve(
    @Param('id') id: string,
    @Body('note') note: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordDecision(id, { decision: 'APPROVED', note }, user);
  }

  @Post(':id/reject')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.CONSUMER)
  reject(
    @Param('id') id: string,
    @Body('note') note: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.recordDecision(id, { decision: 'REJECTED', note }, user);
  }

  @Post(':id/convert-to-order')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER)
  convertToOrder(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.convertToOrder(id, user);
  }

  @Post(':id/convert-order')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER)
  convertOrderAlias(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.convertToOrder(id, user);
  }
}
