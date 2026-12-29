import { Body, Controller, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CreateInstallationDto,
  UpdateInstallationDto,
  UpdateProjectStatusDto,
} from './projects-installations.dto';
import { ProjectsInstallationsService } from './projects-installations.service';

@Controller()
export class ProjectsInstallationsController {
  constructor(private readonly service: ProjectsInstallationsService) {}

  @Get('projects')
  @Roles(...STAFF_ROLES)
  listProjects(@Query('status') status?: string) {
    return this.service.listProjects(status);
  }

  @Patch('projects/:id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.SALES_MANAGER)
  updateProjectStatus(
    @Param('id') id: string,
    @Body() dto: UpdateProjectStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateProjectStatus(id, dto, user);
  }

  @Get('installations')
  @Roles(...STAFF_ROLES)
  listInstallations(@Query('progressStatus') progressStatus?: string) {
    return this.service.listInstallations(progressStatus);
  }

  @Post('installations')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER)
  schedule(@Body() dto: CreateInstallationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.scheduleInstallation(dto, user);
  }

  @Patch('installations/:id/progress')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.INSTALLATION_TEAM)
  updateProgress(
    @Param('id') id: string,
    @Body() dto: UpdateInstallationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateInstallation(id, dto, user);
  }

  @Get('installations/:id/certificate-html')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async certificateHtml(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderCertificateHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }
}
