import { IsEmail, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateLeadDto {
  @IsIn(['WEBSITE', 'PHONE', 'WHATSAPP', 'EMPLOYEE', 'REFERRAL', 'DEALER'])
  source!: string;

  @IsString()
  consumerName!: string;

  @IsString()
  mobile!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  city!: string;

  @IsOptional()
  @IsIn(['RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'INSTITUTIONAL'])
  consumerType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyBill?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedKw?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsString()
  nextFollowUpAt?: string;
}

export class UpdateLeadDto {
  @IsOptional()
  @IsIn(['NEW', 'CONTACTED', 'QUALIFIED', 'SITE_SURVEY', 'SURVEY_SCHEDULED', 'QUOTATION', 'QUOTED', 'WON', 'LOST'])
  status?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  nextFollowUpAt?: string;
}

export class CreateLeadFollowUpDto {
  @IsOptional()
  @IsIn(['PHONE', 'WHATSAPP', 'EMAIL', 'IN_PERSON'])
  channel?: string;

  @IsString()
  outcome!: string;

  @IsString()
  notes!: string;

  @IsOptional()
  @IsString()
  nextFollowUpAt?: string;
}

export class ConvertLeadDto {
  @IsString()
  state!: string;

  @IsString()
  district!: string;

  @IsString()
  pinCode!: string;

  @IsString()
  fullAddress!: string;

  @IsOptional()
  @IsIn(['ON_GRID', 'OFF_GRID', 'HYBRID'])
  systemType?: string;

  @IsOptional()
  @IsString()
  projectTitle?: string;

  @IsOptional()
  @IsString()
  discom?: string;

  @IsOptional()
  @IsString()
  connectionNo?: string;
}
