import { IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class ElectricityInputDto {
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

export class CreateConsumerDto {
  @IsString()
  name!: string;

  @IsString()
  mobile!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  state!: string;

  @IsString()
  district!: string;

  @IsString()
  city!: string;

  @IsString()
  pinCode!: string;

  @IsString()
  fullAddress!: string;

  @IsIn(['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'INSTITUTIONAL'])
  consumerType!: string;

  @IsOptional()
  @IsNumber()
  solarRequirementKw?: number;

  @IsOptional()
  @IsIn(['ROOFTOP', 'GROUND_MOUNTED'])
  mountingPreference?: string;

  @IsOptional()
  @IsNumber()
  roofAreaSqFt?: number;

  @IsOptional()
  @IsIn(['RCC', 'METAL', 'GROUND_MOUNTED'])
  roofType?: string;

  @IsOptional()
  @IsIn(['OWNED', 'RENTED', 'LEASED'])
  ownershipType?: string;

  @IsOptional()
  @IsNumber()
  estimatedBudget?: number;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsString()
  assignedEmployeeId?: string;

  @IsOptional()
  @IsBoolean()
  consentAccepted?: boolean;

  @IsOptional()
  electricity?: ElectricityInputDto;
}

export class UpdateConsumerDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  fullAddress?: string;

  @IsOptional()
  @IsNumber()
  solarRequirementKw?: number;

  @IsOptional()
  @IsNumber()
  roofAreaSqFt?: number;

  @IsOptional()
  @IsNumber()
  estimatedBudget?: number;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: string;

  @IsOptional()
  @IsString()
  assignedEmployeeId?: string;
}

export class CreateCommunicationDto {
  @IsIn(['PHONE', 'WHATSAPP', 'EMAIL', 'IN_PERSON', 'SYSTEM'])
  channel!: string;

  @IsIn(['INBOUND', 'OUTBOUND'])
  direction!: string;

  @IsString()
  subject!: string;

  @IsString()
  message!: string;
}
