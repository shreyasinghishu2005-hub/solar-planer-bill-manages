import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UpdateEmployeeDto, CreateEmployeeDto } from './branches-employees.dto';
import { BranchesEmployeesService } from './branches-employees.service';

@Controller()
export class EmployeesAndNotificationsAliasController {
  constructor(private readonly service: BranchesEmployeesService) {}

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

  @Get('employees/:id')
  @Roles(...STAFF_ROLES)
  getEmployee(@Param('id') id: string) {
    return this.service.getEmployeeById(id);
  }

  @Put('employees/:id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  putEmployee(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateEmployee(id, dto, user);
  }

  @Patch('employees/:id/status')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  toggleStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.updateEmployee(id, { status }, user);
  }

  @Get('roles')
  @Roles(...STAFF_ROLES)
  listRoles() {
    return this.service.getRolesMatrix();
  }

  @Get('permissions')
  @Roles(...STAFF_ROLES)
  listPermissions() {
    return this.service.getRolesMatrix();
  }

  @Get('notifications')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  listNotifications(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listNotifications(user);
  }

  @Patch('notifications/:id/read')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  markRead(@Param('id') id: string) {
    return this.service.markNotificationRead(id);
  }

  @Post('notifications/send')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SERVICE_MANAGER)
  sendNotification(
    @Body()
    dto: {
      title: string;
      message: string;
      recipientRole?: string;
      channel?: 'IN_APP' | 'WHATSAPP' | 'EMAIL' | 'SMS';
    },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.sendNotification(dto, user);
  }

  @Get('notifications/preferences')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.service.getNotificationPreferences(user);
  }

  @Put('notifications/preferences')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    dto: {
      inAppEnabled?: boolean;
      emailEnabled?: boolean;
      whatsappEnabled?: boolean;
      smsEnabled?: boolean;
    },
  ) {
    return this.service.updateNotificationPreferences(user, dto);
  }
}
