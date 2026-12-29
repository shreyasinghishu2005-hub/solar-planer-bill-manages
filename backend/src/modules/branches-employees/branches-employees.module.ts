import { Module } from '@nestjs/common';
import { BranchesEmployeesController } from './branches-employees.controller';
import { BranchesEmployeesService } from './branches-employees.service';

@Module({
  controllers: [BranchesEmployeesController],
  providers: [BranchesEmployeesService],
  exports: [BranchesEmployeesService],
})
export class BranchesEmployeesModule {}
