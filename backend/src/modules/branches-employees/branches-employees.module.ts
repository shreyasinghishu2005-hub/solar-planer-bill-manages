import { Module } from '@nestjs/common';
import { BranchesEmployeesController } from './branches-employees.controller';
import { BranchesEmployeesService } from './branches-employees.service';
import { EmployeesAndNotificationsAliasController } from './employees-notifications.controller';

@Module({
  controllers: [BranchesEmployeesController, EmployeesAndNotificationsAliasController],
  providers: [BranchesEmployeesService],
  exports: [BranchesEmployeesService],
})
export class BranchesEmployeesModule {}
