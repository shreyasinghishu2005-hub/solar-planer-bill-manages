import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateSurveyDto } from './surveys.dto';
import { SurveysService } from './surveys.service';

@Controller(['surveys', 'site-surveys'])
export class SurveysController {
  constructor(private readonly service: SurveysService) {}

  @Get()
  @Roles(...STAFF_ROLES)
  list(@Query('projectId') projectId?: string) {
    return this.service.list(projectId);
  }

  @Post()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SURVEY_ENGINEER, ROLES.PROJECT_MANAGER)
  create(@Body() dto: CreateSurveyDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES)
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }

  @Put(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SURVEY_ENGINEER, ROLES.PROJECT_MANAGER)
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateSurveyDto>,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, user);
  }

  @Post(':id/measurements')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SURVEY_ENGINEER, ROLES.PROJECT_MANAGER)
  saveMeasurements(
    @Param('id') id: string,
    @Body() dto: Partial<CreateSurveyDto>,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, user);
  }

  @Post(':id/complete')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SURVEY_ENGINEER, ROLES.PROJECT_MANAGER)
  complete(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.update(id, { status: 'COMPLETED' }, user);
  }
}
