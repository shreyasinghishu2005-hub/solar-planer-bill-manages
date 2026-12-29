import { IsArray, IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateProjectStatusDto {
  @IsIn([
    'LEAD',
    'REGISTERED',
    'SITE_SURVEY',
    'SOLAR_PLANNING',
    'QUOTATION',
    'ORDER_CONFIRMED',
    'INSTALLATION',
    'COMMISSIONING',
    'AFTER_SALES',
  ])
  status!: string;
}

export class CreateInstallationDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  projectManagerId?: string;

  @IsString()
  technicianTeam!: string;

  @IsString()
  scheduledDate!: string;

  @IsOptional()
  @IsArray()
  checklist?: Array<{ item: string; passed: boolean }>;
}

export class UpdateInstallationDto {
  @IsOptional()
  @IsIn(['PENDING', 'IN_PROGRESS', 'COMPLETED'])
  progressStatus?: string;

  @IsOptional()
  @IsString()
  technicianTeam?: string;

  @IsOptional()
  @IsString()
  netMeterSerial?: string;

  @IsOptional()
  @IsString()
  inverterSerial?: string;

  @IsOptional()
  @IsString()
  handoverNotes?: string;

  @IsOptional()
  @IsArray()
  checklist?: Array<{ item: string; passed: boolean }>;

  @IsOptional()
  @IsArray()
  photos?: Array<{ stage: string; label: string; capturedAt: string }>;
}
