import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ROLES, STAFF_ROLES } from '../../common/constants/roles.constant';
import { Roles } from '../../common/decorators/roles.decorator';
import { ConsumersService } from './consumers.service';

class CreateElectricityDto {
  @IsString()
  consumerId!: string;

  @IsString()
  discom!: string;

  @IsString()
  connectionNo!: string;

  @IsIn(['SINGLE_PHASE', 'THREE_PHASE'])
  connectionType!: string;

  @IsNumber()
  @Min(0)
  monthlyUnitsKwh!: number;

  @IsNumber()
  @Min(0)
  averageBillAmount!: number;

  @IsNumber()
  @Min(0)
  sanctionedLoadKw!: number;
}

class UpdateElectricityDto {
  @IsOptional()
  @IsString()
  discom?: string;

  @IsOptional()
  @IsIn(['SINGLE_PHASE', 'THREE_PHASE'])
  connectionType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyUnitsKwh?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  averageBillAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sanctionedLoadKw?: number;
}

@Controller('electricity-details')
export class ElectricityController {
  constructor(private readonly service: ConsumersService) {}

  @Post()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.SURVEY_ENGINEER)
  create(@Body() dto: CreateElectricityDto) {
    return this.service.upsertElectricityDetails(dto);
  }

  @Get(':consumerId')
  @Roles(...STAFF_ROLES)
  getByConsumer(@Param('consumerId') consumerId: string) {
    return this.service.getElectricityByConsumer(consumerId);
  }

  @Put(':id')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_EXECUTIVE, ROLES.SURVEY_ENGINEER)
  update(@Param('id') id: string, @Body() dto: UpdateElectricityDto) {
    return this.service.updateElectricityDetail(id, dto);
  }

  @Get(':id/consumption')
  @Roles(...STAFF_ROLES, ROLES.CONSUMER)
  getConsumption(@Param('id') id: string) {
    return this.service.getElectricityConsumption(id);
  }
}
