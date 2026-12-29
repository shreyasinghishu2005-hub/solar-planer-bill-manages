import { Controller, Get } from '@nestjs/common';
import { STAFF_ROLES } from '../../common/constants/roles.constant';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReportsService } from './reports.service';

@Controller(['reports', 'analytics'])
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('overview')
  @Roles(...STAFF_ROLES)
  overview() {
    return this.service.getOverview();
  }

  @Get('dashboard')
  @Roles(...STAFF_ROLES)
  dashboard() {
    return this.service.getOverview();
  }

  @Get('analytics')
  @Roles(...STAFF_ROLES)
  analytics() {
    return this.service.getFullAnalytics();
  }

  @Get('consumers')
  @Roles(...STAFF_ROLES)
  async consumerStats() {
    return (await this.service.getFullAnalytics()).consumerReports;
  }

  @Get('leads')
  @Roles(...STAFF_ROLES)
  async leadStats() {
    return (await this.service.getOverview()).leadsCount;
  }

  @Get('projects')
  @Roles(...STAFF_ROLES)
  async projectStats() {
    return (await this.service.getFullAnalytics()).projectReports;
  }

  @Get('revenue')
  @Roles(...STAFF_ROLES)
  async revenueStats() {
    return (await this.service.getFullAnalytics()).financialReports;
  }

  @Get('expenses')
  @Roles(...STAFF_ROLES)
  async expenseStats() {
    return (await this.service.getFullAnalytics()).financialReports;
  }

  @Get('inventory')
  @Roles(...STAFF_ROLES)
  async inventoryStats() {
    return (await this.service.getFullAnalytics()).inventoryReports;
  }

  @Get('solar-generation')
  @Roles(...STAFF_ROLES)
  async solarGenStats() {
    return (await this.service.getFullAnalytics()).solarReports;
  }

  @Get('export')
  @Roles(...STAFF_ROLES)
  exportReport() {
    return this.service.getFullAnalytics();
  }
}
