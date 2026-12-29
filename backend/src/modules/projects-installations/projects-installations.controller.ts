import { Body, Controller, Get, Param, Patch, Post, Put, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CreateInstallationDto,
  CreateProjectDto,
  CreateProjectTaskDto,
  UpdateInstallationDto,
  UpdateProjectDto,
  UpdateProjectStatusDto,
  UpdateProjectTaskDto,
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

  @Post('projects')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.PROJECT_MANAGER)
  createProject(@Body() dto: CreateProjectDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createProject(dto, user);
  }

  @Get('projects/:id')
  @Roles(...STAFF_ROLES)
  getProject(@Param('id') id: string) {
    return this.service.getProjectById(id);
  }

  @Put('projects/:id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.SALES_MANAGER)
  updateProject(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateProject(id, dto, user);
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

  @Patch('projects/:id/assign')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.SALES_MANAGER)
  assignProjectManager(
    @Param('id') id: string,
    @Body('managerId') managerId: string,
    @Body('assignedManagerId') assignedManagerId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateProject(id, { assignedManagerId: assignedManagerId || managerId }, user);
  }

  @Get('projects/:id/timeline')
  @Roles(...STAFF_ROLES)
  getProjectTimeline(@Param('id') id: string) {
    return this.service.getProjectTimeline(id);
  }

  @Get('projects/:id/tasks')
  @Roles(...STAFF_ROLES)
  listTasks(@Param('id') id: string) {
    return this.service.listProjectTasks(id);
  }

  @Post('projects/:id/tasks')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.INSTALLATION_TEAM, ROLES.SALES_MANAGER)
  createTask(
    @Param('id') id: string,
    @Body() dto: CreateProjectTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.createProjectTask(id, dto, user);
  }

  @Patch('projects/tasks/:taskId')
  @Roles(...STAFF_ROLES)
  updateTask(@Param('taskId') taskId: string, @Body() dto: UpdateProjectTaskDto) {
    return this.service.updateProjectTask(taskId, dto);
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

  @Get('installations/:id')
  @Roles(...STAFF_ROLES)
  getInstallation(@Param('id') id: string) {
    return this.service.getInstallationById(id);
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

  @Patch('installations/:id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.INSTALLATION_TEAM)
  updateStatusAlias(
    @Param('id') id: string,
    @Body() dto: UpdateInstallationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateInstallation(id, dto, user);
  }

  @Post('installations/:id/inspection')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.INSTALLATION_TEAM)
  recordInspection(
    @Param('id') id: string,
    @Body() dto: UpdateInstallationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateInstallation(id, dto, user);
  }

  @Post('installations/:id/commission')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.INSTALLATION_TEAM)
  commission(
    @Param('id') id: string,
    @Body() dto: UpdateInstallationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateInstallation(id, { ...dto, progressStatus: 'COMPLETED' }, user);
  }

  @Get('installations/:id/certificate-html')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async certificateHtml(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderCertificateHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  @Get('installations/:id/report')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  async reportAlias(@Param('id') id: string, @Res() res: Response) {
    const html = await this.service.renderCertificateHtml(id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }
}
