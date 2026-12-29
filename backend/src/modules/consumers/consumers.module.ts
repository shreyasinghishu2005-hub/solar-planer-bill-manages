import { Module } from '@nestjs/common';
import { ConsumersController } from './consumers.controller';
import { ConsumersService } from './consumers.service';
import { ElectricityController } from './electricity.controller';

@Module({
  controllers: [ConsumersController, ElectricityController],
  providers: [ConsumersService],
  exports: [ConsumersService],
})
export class ConsumersModule {}
