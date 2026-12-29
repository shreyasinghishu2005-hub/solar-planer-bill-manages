import { Module } from '@nestjs/common';
import { ServiceWarrantyController } from './service-warranty.controller';
import { ServiceWarrantyService } from './service-warranty.service';

@Module({
  controllers: [ServiceWarrantyController],
  providers: [ServiceWarrantyService],
  exports: [ServiceWarrantyService],
})
export class ServiceWarrantyModule {}
