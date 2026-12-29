import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsIn(['PENDING_ADVANCE', 'CONFIRMED', 'IN_EXECUTION', 'COMPLETED', 'CANCELLED'])
  contractStatus!: string;

  @IsOptional()
  @IsString()
  contractNotes?: string;
}
