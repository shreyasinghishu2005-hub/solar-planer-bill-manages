import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateAmcDto, CreateTicketDto, UpdateTicketDto } from './service-warranty.dto';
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

  @Post('check-renewals')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SERVICE_MANAGER)
  checkRenewals() {
    return this.service.runRenewalChecks();
  }
}
