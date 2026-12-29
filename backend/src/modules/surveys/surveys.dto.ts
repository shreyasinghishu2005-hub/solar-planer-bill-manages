import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateSurveyDto {
  @IsString()
  projectId!: string;

  @IsNumber()
  @Min(10)
  roofArea!: number;

  @IsOptional()
  @IsIn(['SQ_FT', 'SQ_M'])
  areaUnit?: 'SQ_FT' | 'SQ_M';

  @IsIn(['NORTH', 'SOUTH', 'EAST', 'WEST'])
  roofDirection!: string;

  @IsIn(['RCC', 'METAL', 'GROUND_MOUNTED'])
  roofType!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(80)
  shadowPercentage?: number;

  @IsOptional()
  @IsNumber()
  gpsLat?: number;

  @IsOptional()
  @IsNumber()
  gpsLng?: number;

  @IsNumber()
  @Min(0)
  monthlyUnitsKwh!: number;

  @IsNumber()
  @Min(0)
  averageBillAmount!: number;

  @IsIn(['SINGLE_PHASE', 'THREE_PHASE'])
  connectionType!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsIn(['SCHEDULED', 'COMPLETED'])
  status?: string;
}
