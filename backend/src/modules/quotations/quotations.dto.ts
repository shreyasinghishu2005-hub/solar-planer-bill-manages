import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateQuotationDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  designId?: string;

  @IsString()
  panelBrand!: string;

  @IsString()
  panelSpecs!: string;

  @IsNumber()
  @Min(100)
  panelWattageWp!: number;

  @IsNumber()
  @Min(0)
  panelQuantity!: number;

  @IsString()
  inverterBrand!: string;

  @IsNumber()
  @Min(0.5)
  inverterCapacityKw!: number;

  @IsOptional()
  @IsString()
  batteryDetails?: string;

  @IsString()
  mountingStructure!: string;

  @IsString()
  cablesAndProtection!: string;

  @IsNumber()
  @Min(0)
  subtotalEquipment!: number;

  @IsNumber()
  @Min(0)
  installationCharge!: number;

  @IsNumber()
  @Min(0)
  transportCharge!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  gstRatePercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedSubsidy?: number;

  @IsNumber()
  @Min(0)
  advanceAmount!: number;

  @IsString()
  validUntil!: string;

  @IsString()
  termsAndConditions!: string;

  @IsOptional()
  @IsIn(['DRAFT', 'SENT'])
  status?: string;
}

export class QuotationDecisionDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  note?: string;
}
