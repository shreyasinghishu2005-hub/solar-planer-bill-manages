import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuditLogService } from './services/audit-log.service';
import { AutomationService } from './services/automation.service';
import { StorageService } from './services/storage.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'solar-planner-local-dev-jwt-secret-2026',
      signOptions: { expiresIn: '12h' },
    }),
  ],
  providers: [AuditLogService, AutomationService, StorageService, JwtAuthGuard, RolesGuard],
  exports: [JwtModule, AuditLogService, AutomationService, StorageService, JwtAuthGuard, RolesGuard],
})
export class CommonModule {}
