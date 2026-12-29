import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { Roles } from '../../common/decorators/roles.decorator';
import { IngestGenerationDto, MonitoringService } from './monitoring.service';

@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly service: MonitoringService) {}

  @Get('project/:projectId')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  listByProject(@Param('projectId') projectId: string) {
    return this.service.listByProject(projectId);
  }

  @Post('ingest')
  @Roles(...STAFF_ROLES)
  ingest(@Body() dto: IngestGenerationDto) {
    return this.service.ingest(dto);
  }

  @Post('simulate/:projectId')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  simulate(@Param('projectId') projectId: string) {
    return this.service.simulateReading(projectId);
  }
}
