import { IsArray, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  consumerId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsIn(['ON_GRID', 'OFF_GRID', 'HYBRID'])
  systemType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  capacityKw?: number;

  @IsOptional()
  @IsString()
  assignedManagerId?: string;
}

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsIn(['ON_GRID', 'OFF_GRID', 'HYBRID'])
  systemType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  capacityKw?: number;

  @IsOptional()
  @IsString()
  assignedManagerId?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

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

export class CreateProjectTaskDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH'])
  priority?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;
}

export class UpdateProjectTaskDto {
  @IsOptional()
  @IsIn(['TODO', 'IN_PROGRESS', 'DONE'])
  status?: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH'])
  priority?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;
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
