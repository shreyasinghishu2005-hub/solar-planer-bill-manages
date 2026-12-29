import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CalculateSolarDto, SaveSolarDesignDto } from './solar-calculator.dto';
import { SolarCalculatorService } from './solar-calculator.service';

@Controller(['solar-calculator', 'solar-designs'])
export class SolarCalculatorController {
  constructor(private readonly service: SolarCalculatorService) {}

  @Post('preview')
  @Roles(...STAFF_ROLES)
  preview(@Body() dto: CalculateSolarDto) {
    return this.service.calculate(dto);
  }

  @Post('calculate')
  @Roles(...STAFF_ROLES)
  calculate(@Body() dto: CalculateSolarDto) {
    return this.service.calculate(dto);
  }

  @Get('designs')
  @Roles(...STAFF_ROLES)
  listDesigns(@Query('projectId') projectId?: string) {
    return this.service.listDesigns(projectId);
  }

  @Get()
  @Roles(...STAFF_ROLES)
  listAll(@Query('projectId') projectId?: string) {
    return this.service.listDesigns(projectId);
  }

  @Post('designs')
  @Roles(
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN,
    ROLES.SURVEY_ENGINEER,
    ROLES.SALES_MANAGER,
    ROLES.SALES_EXECUTIVE,
    ROLES.PROJECT_MANAGER,
  )
  saveDesign(@Body() dto: SaveSolarDesignDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.saveDesign(dto, user);
  }

  @Post()
  @Roles(
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN,
    ROLES.SURVEY_ENGINEER,
    ROLES.SALES_MANAGER,
    ROLES.SALES_EXECUTIVE,
    ROLES.PROJECT_MANAGER,
  )
  createDesign(@Body() dto: SaveSolarDesignDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.saveDesign(dto, user);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES)
  getDesign(@Param('id') id: string) {
    return this.service.getDesignById(id);
  }

  @Get(':id/generation')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  getGeneration(@Param('id') id: string) {
    return this.service.getGenerationEstimate(id);
  }

  @Get(':id/savings')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  getSavings(@Param('id') id: string) {
    return this.service.getSavingsEstimate(id);
  }
}
