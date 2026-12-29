import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CalculateSolarDto, SaveSolarDesignDto } from './solar-calculator.dto';
import { SolarCalculatorService } from './solar-calculator.service';

@Controller('solar-calculator')
export class SolarCalculatorController {
  constructor(private readonly service: SolarCalculatorService) {}

  @Post('preview')
  @Roles(...STAFF_ROLES)
  preview(@Body() dto: CalculateSolarDto) {
    return this.service.calculate(dto);
  }

  @Get('designs')
  @Roles(...STAFF_ROLES)
  listDesigns(@Query('projectId') projectId?: string) {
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
}
