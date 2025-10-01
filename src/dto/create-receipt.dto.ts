import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateReceiptDto {
  @ApiProperty({ description: 'Payment method used' })
  @IsString()
  paymentMethod: string;

  @ApiProperty({ description: 'Transaction ID from payment processor', required: false })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}