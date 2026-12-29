import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CommonModule } from './common/common.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { BranchesEmployeesModule } from './modules/branches-employees/branches-employees.module';
import { ConsumersModule } from './modules/consumers/consumers.module';
import { LeadsModule } from './modules/leads/leads.module';
import { SurveysModule } from './modules/surveys/surveys.module';
import { SolarCalculatorModule } from './modules/solar-calculator/solar-calculator.module';
import { QuotationsModule } from './modules/quotations/quotations.module';
import { OrdersModule } from './modules/orders/orders.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    PrismaModule,
    CommonModule,
    AuthModule,
    BranchesEmployeesModule,
    ConsumersModule,
    LeadsModule,
    SurveysModule,
    SolarCalculatorModule,
    QuotationsModule,
    OrdersModule,
    InventoryModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
