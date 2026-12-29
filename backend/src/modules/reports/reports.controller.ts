import { Controller, Get } from '@nestjs/common';
import { STAFF_ROLES } from '../../common/constants/roles.constant';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('overview')
  @Roles(...STAFF_ROLES)
  overview() {
    return this.service.getOverview();
  }

  @Get('analytics')
  @Roles(...STAFF_ROLES)
  analytics() {
    return this.service.getFullAnalytics();
  }
}
