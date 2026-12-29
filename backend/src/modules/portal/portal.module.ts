import { Module } from '@nestjs/common';
import { QuotationsModule } from '../quotations/quotations.module';
import { ServiceWarrantyModule } from '../service-warranty/service-warranty.module';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

@Module({
  imports: [ServiceWarrantyModule, QuotationsModule],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}
