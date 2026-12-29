import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CreateSubsidyApplicationDto,
  CreateSubsidySchemeDto,
  UpdateSubsidyApplicationDto,
} from './subsidies.dto';
import { SubsidiesService } from './subsidies.service';

@Controller('subsidies')
export class SubsidiesController {
  constructor(private readonly service: SubsidiesService) {}

  @Get('schemes')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  listSchemes() {
    return this.service.listSchemes();
  }

  @Post('schemes')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  createScheme(@Body() dto: CreateSubsidySchemeDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createScheme(dto, user);
  }

  @Get('calculate')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  calculate(
    @Query('consumerType') consumerType = 'RESIDENTIAL',
    @Query('systemType') systemType = 'ON_GRID',
    @Query('capacityKw') capacityKw = '3',
  ) {
    return this.service.calculateEligibility(consumerType, systemType, Number(capacityKw));
  }

  @Get('applications')
  @Roles(...STAFF_ROLES)
  listApplications() {
    return this.service.listApplications();
  }

  @Get('applications/:id')
  @Roles(...STAFF_ROLES)
  getApplication(@Param('id') id: string) {
    return this.service.getApplicationById(id);
  }

  @Post('applications')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.ACCOUNTANT)
  createApplication(
    @Body() dto: CreateSubsidyApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createApplication(dto, user);
  }

  @Patch('applications/:id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.ACCOUNTANT)
  updateApplication(
    @Param('id') id: string,
    @Body() dto: UpdateSubsidyApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateApplication(id, dto, user);
  }

  @Patch('applications/:id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.ACCOUNTANT)
  updateStatusAlias(
    @Param('id') id: string,
    @Body() dto: UpdateSubsidyApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateApplication(id, dto, user);
  }
}
