import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  AddTicketCommentDto,
  CreateAmcDto,
  CreateMaintenanceVisitDto,
  CreateTicketDto,
  UpdateTicketDto,
} from './service-warranty.dto';
import { ServiceWarrantyService } from './service-warranty.service';

@Controller('service')
export class ServiceWarrantyController {
  constructor(private readonly service: ServiceWarrantyService) {}

  @Get('tickets')
  @Roles(...STAFF_ROLES)
  listTickets(@Query('status') status?: string) {
    return this.service.listTickets(status);
  }

  @Post('tickets')
  @Roles(...STAFF_ROLES)
  createTicket(@Body() dto: CreateTicketDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createTicket(dto, user);
  }

  @Get('tickets/:id')
  @Roles(...STAFF_ROLES)
  getTicket(@Param('id') id: string) {
    return this.service.getTicketById(id);
  }

  @Patch('tickets/:id')
  @Roles(
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN,
    ROLES.SERVICE_MANAGER,
    ROLES.INSTALLATION_TEAM,
    ROLES.PROJECT_MANAGER,
  )
  updateTicket(
    @Param('id') id: string,
    @Body() dto: UpdateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateTicket(id, dto, user);
  }

  @Post('tickets/:id/comments')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  addComment(
    @Param('id') id: string,
    @Body() dto: AddTicketCommentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.addTicketComment(id, dto, user);
  }

  @Get('warranties')
  @Roles(...STAFF_ROLES)
  listWarranties() {
    return this.service.listWarranties();
  }

  @Get('amc')
  @Roles(...STAFF_ROLES)
  listAmc() {
    return this.service.listAmcContracts();
  }

  @Post('amc')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER)
  createAmc(@Body() dto: CreateAmcDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createAmc(dto, user);
  }

  @Get('maintenance-visits')
  @Roles(...STAFF_ROLES)
  listVisits() {
    return this.service.listMaintenanceVisits();
  }

  @Post('maintenance-visits')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER, ROLES.INSTALLATION_TEAM)
  createVisit(@Body() dto: CreateMaintenanceVisitDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createMaintenanceVisit(dto, user);
  }

  @Patch('maintenance-visits/:id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER, ROLES.INSTALLATION_TEAM)
  updateVisit(@Param('id') id: string, @Body('status') status: string, @Body('notes') notes?: string) {
    return this.service.updateMaintenanceVisit(id, status, notes);
  }

  @Post('check-renewals')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER)
  checkRenewals() {
    return this.service.runRenewalChecks();
  }
}

@Controller()
export class ServiceTicketsAliasController {
  constructor(private readonly service: ServiceWarrantyService) {}

  @Get('service-tickets')
  @Roles(...STAFF_ROLES)
  listTickets(@Query('status') status?: string) {
    return this.service.listTickets(status);
  }

  @Post('service-tickets')
  @Roles(...STAFF_ROLES)
  createTicket(@Body() dto: CreateTicketDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createTicket(dto, user);
  }

  @Get('service-tickets/:id')
  @Roles(...STAFF_ROLES)
  getTicket(@Param('id') id: string) {
    return this.service.getTicketById(id);
  }

  @Patch('service-tickets/:id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER, ROLES.INSTALLATION_TEAM, ROLES.PROJECT_MANAGER)
  updateStatus(@Param('id') id: string, @Body('status') status: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.updateTicket(id, { status }, user);
  }

  @Patch('service-tickets/:id/assign')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER, ROLES.PROJECT_MANAGER)
  assignTech(
    @Param('id') id: string,
    @Body('assignedTechnicianId') assignedTechnicianId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateTicket(id, { assignedTechnicianId, status: 'ASSIGNED' }, user);
  }

  @Post('service-tickets/:id/comments')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  addComment(@Param('id') id: string, @Body() dto: AddTicketCommentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.addTicketComment(id, dto, user);
  }

  @Get('warranties')
  @Roles(...STAFF_ROLES)
  listWarranties() {
    return this.service.listWarranties();
  }

  @Get('amc')
  @Roles(...STAFF_ROLES)
  listAmc() {
    return this.service.listAmcContracts();
  }

  @Post('amc')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER)
  createAmc(@Body() dto: CreateAmcDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createAmc(dto, user);
  }

  @Get('maintenance-visits')
  @Roles(...STAFF_ROLES)
  listVisits() {
    return this.service.listMaintenanceVisits();
  }

  @Post('maintenance-visits')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER, ROLES.INSTALLATION_TEAM)
  createVisit(@Body() dto: CreateMaintenanceVisitDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createMaintenanceVisit(dto, user);
  }
}
