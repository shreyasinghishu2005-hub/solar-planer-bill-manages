import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateSubsidySchemeDto {
  @IsString()
  code!: string;

  @IsString()
  name!: string;

  @IsIn(['RESIDENTIAL', 'INSTITUTIONAL', 'ALL'])
  consumerCategory!: string;

  @IsIn(['ON_GRID', 'HYBRID', 'ALL'])
  systemType!: string;

  @IsNumber()
  @Min(1)
  maxEligibleKw!: number;

  @IsNumber()
  @Min(0)
  rateFirst2Kw!: number;

  @IsNumber()
  @Min(0)
  rateUpTo3Kw!: number;

  @IsNumber()
  @Min(0)
  maxSubsidyCap!: number;

  @IsString()
  rulesDescription!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateSubsidyApplicationDto {
  @IsString()
  projectId!: string;

  @IsString()
  schemeId!: string;

  @IsString()
  discomName!: string;

  @IsOptional()
  @IsString()
  applicationRef?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSubsidyApplicationDto {
  @IsOptional()
  @IsIn(['DRAFT', 'SUBMITTED', 'INSPECTION_PENDING', 'APPROVED', 'DISBURSED', 'REJECTED'])
  applicationStatus?: string;

  @IsOptional()
  @IsIn(['PENDING', 'SCHEDULED', 'PASSED', 'FAILED'])
  inspectionStatus?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  subsidyAmountApproved?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  disbursedAmount?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
