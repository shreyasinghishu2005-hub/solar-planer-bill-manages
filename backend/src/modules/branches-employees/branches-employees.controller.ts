import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateBranchDto, CreateEmployeeDto, UpdateEmployeeDto } from './branches-employees.dto';
import { BranchesEmployeesService } from './branches-employees.service';

@Controller('access')
export class BranchesEmployeesController {
  constructor(private readonly service: BranchesEmployeesService) {}

  @Get('branches')
  @Roles(...STAFF_ROLES)
  listBranches() {
    return this.service.listBranches();
  }

  @Post('branches')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  createBranch(@Body() dto: CreateBranchDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createBranch(dto, user);
  }

  @Get('employees')
  @Roles(...STAFF_ROLES)
  listEmployees() {
    return this.service.listEmployees();
  }

  @Post('employees')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  createEmployee(@Body() dto: CreateEmployeeDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.createEmployee(dto, user);
  }

  @Patch('employees/:id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  updateEmployee(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateEmployee(id, dto, user);
  }

  @Get('roles-matrix')
  @Roles(...STAFF_ROLES)
  getRolesMatrix() {
    return this.service.getRolesMatrix();
  }

  @Get('audit-logs')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  listAuditLogs(@Query('limit') limit?: string, @Query('entityType') entityType?: string) {
    return this.service.listAuditLogs(limit ? Number(limit) : 50, entityType);
  }

  @Get('notifications')
  @Roles(...STAFF_ROLES)
  listNotifications(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listNotifications(user);
  }

  @Patch('notifications/:id/read')
  @Roles(...STAFF_ROLES)
  markNotificationRead(@Param('id') id: string) {
    return this.service.markNotificationRead(id);
  }
}
