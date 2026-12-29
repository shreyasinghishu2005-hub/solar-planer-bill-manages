import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateTicketDto {
  @IsString()
  consumerId!: string;

  @IsOptional()
  @IsString()
  projectId?: string;

  @IsIn(['INVERTER_FAULT', 'LOW_GENERATION', 'CLEANING', 'WIRING', 'NET_METER', 'BATTERY', 'OTHER'])
  category!: string;

  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  priority!: string;

  @IsOptional()
  @IsIn(['MINOR', 'MODERATE', 'MAJOR', 'CRITICAL'])
  severity?: string;

  @IsString()
  description!: string;
}

export class UpdateTicketDto {
  @IsOptional()
  @IsIn(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
  status?: string;

  @IsOptional()
  @IsString()
  assignedTechnicianId?: string;

  @IsOptional()
  @IsString()
  visitScheduledAt?: string;

  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @IsOptional()
  @IsString()
  beforePhotoUrl?: string;

  @IsOptional()
  @IsString()
  afterPhotoUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  customerRating?: number;

  @IsOptional()
  @IsString()
  customerFeedback?: string;
}

export class CreateAmcDto {
  @IsString()
  projectId!: string;

  @IsString()
  planName!: string;

  @IsNumber()
  @Min(0)
  annualFee!: number;

  @IsInt()
  @Min(1)
  visitsPerYear!: number;
}

export class CreateMaintenanceVisitDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  amcContractId?: string;

  @IsOptional()
  @IsString()
  technicianId?: string;

  @IsString()
  scheduledDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddTicketCommentDto {
  @IsString()
  comment!: string;
}
