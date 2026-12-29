import { Module } from '@nestjs/common';
import { ServiceTicketsAliasController, ServiceWarrantyController } from './service-warranty.controller';
import { ServiceWarrantyService } from './service-warranty.service';

@Module({
  controllers: [ServiceWarrantyController, ServiceTicketsAliasController],
  providers: [ServiceWarrantyService],
  exports: [ServiceWarrantyService],
})
export class ServiceWarrantyModule {}
