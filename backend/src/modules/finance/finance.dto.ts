import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class RecordPaymentDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  orderId?: string;

  @IsIn(['ADVANCE', 'INSTALLMENT', 'FINAL'])
  paymentType!: string;

  @IsNumber()
  @Min(1)
  amount!: number;

  @IsIn(['UPI', 'BANK_TRANSFER', 'CARD', 'CASH', 'CHEQUE', 'GATEWAY'])
  paymentMethod!: string;

  @IsOptional()
  @IsString()
  transactionRef?: string;

  @IsOptional()
  @IsIn(['PAID', 'PENDING', 'OVERDUE'])
  status?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateExpenseDto {
  @IsString()
  projectId!: string;

  @IsIn(['MATERIAL', 'LABOR', 'TRANSPORT', 'LIAISON', 'COMMISSIONING', 'OTHER'])
  category!: string;

  @IsString()
  description!: string;

  @IsNumber()
  @Min(1)
  amount!: number;

  @IsOptional()
  @IsString()
  vendorName?: string;
}

export class CreateRefundDto {
  @IsString()
  projectId!: string;

  @IsOptional()
  @IsString()
  paymentId?: string;

  @IsNumber()
  @Min(1)
  amount!: number;

  @IsString()
  reason!: string;
}
