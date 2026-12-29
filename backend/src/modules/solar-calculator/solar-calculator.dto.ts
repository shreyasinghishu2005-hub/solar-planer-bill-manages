import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CalculateSolarDto {
  @IsNumber()
  @Min(10)
  monthlyUnitsKwh!: number;

  @IsNumber()
  @Min(0)
  monthlyBillAmount!: number;

  @IsNumber()
  @Min(20)
  availableRoofArea!: number;

  @IsOptional()
  @IsIn(['SQ_FT', 'SQ_M'])
  areaUnit?: 'SQ_FT' | 'SQ_M';

  @IsIn(['NORTH', 'SOUTH', 'EAST', 'WEST'])
  roofDirection!: string;

  @IsIn(['RCC', 'METAL', 'GROUND_MOUNTED'])
  roofType!: string;

  @IsIn(['SINGLE_PHASE', 'THREE_PHASE'])
  connectionType!: string;

  @IsIn(['ON_GRID', 'OFF_GRID', 'HYBRID'])
  systemType!: string;

  @IsOptional()
  @IsNumber()
  @Min(300)
  @Max(750)
  panelWattageWp?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(60)
  shadowPercentage?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  gpsLat?: number;

  @IsOptional()
  @IsNumber()
  gpsLng?: number;
}

export class SaveSolarDesignDto extends CalculateSolarDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  surveyId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  overrideCapacityKw?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  overridePanelCount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  overrideInverterKw?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  overrideBatteryKwh?: number;

  @IsOptional()
  @IsString()
  engineeringNotes?: string;
}
