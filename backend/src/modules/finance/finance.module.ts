import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { PaymentsAliasController } from './payments-alias.controller';

@Module({
  controllers: [FinanceController, PaymentsAliasController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
