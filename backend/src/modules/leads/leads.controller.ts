import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ConvertLeadDto, CreateLeadDto, CreateLeadFollowUpDto, UpdateLeadDto } from './leads.dto';
import { LeadsService } from './leads.service';

@Controller('leads')
export class LeadsController {
  constructor(private readonly service: LeadsService) {}

  @Public()
  @Post('public-enquiry')
  capturePublicEnquiry(@Body() dto: CreateLeadDto) {
    return this.service.create(dto);
  }

  @Get('analytics')
  @Roles(...STAFF_ROLES)
  analytics() {
    return this.service.getAnalytics();
  }

  @Get()
  @Roles(...STAFF_ROLES)
  list(@Query('status') status?: string, @Query('aiCategory') aiCategory?: string) {
    return this.service.list(status, aiCategory);
  }

  @Post()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  create(@Body() dto: CreateLeadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES)
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }

  @Patch(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  update(@Param('id') id: string, @Body() dto: UpdateLeadDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.update(id, dto, user);
  }

  @Patch(':id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  updateStatus(@Param('id') id: string, @Body('status') status: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.update(id, { status }, user);
  }

  @Patch(':id/assign')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER)
  assign(
    @Param('id') id: string,
    @Body('assignedToId') assignedToId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.update(id, { assignedToId }, user);
  }

  @Get(':id/follow-ups')
  @Roles(...STAFF_ROLES)
  listFollowUps(@Param('id') id: string) {
    return this.service.listFollowUps(id);
  }

  @Post(':id/follow-ups')
  @Roles(...STAFF_ROLES)
  addFollowUp(
    @Param('id') id: string,
    @Body() dto: CreateLeadFollowUpDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.addFollowUp(id, dto, user);
  }

  @Post(':id/convert')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE)
  convert(
    @Param('id') id: string,
    @Body() dto: ConvertLeadDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.convertToConsumerAndProject(id, dto, user);
  }
}
