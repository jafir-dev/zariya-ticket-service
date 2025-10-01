import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsDate } from 'class-validator';
import { InvoiceStatus } from '../entities/invoice.entity';

export class CreateInvoiceDto {
  @ApiProperty({ description: 'Associated ticket ID' })
  @IsString()
  ticketId: string;

  @ApiProperty({ description: 'Associated quote ID' })
  @IsString()
  quoteId: string;

  @ApiProperty({ description: 'Tenant user ID' })
  @IsString()
  tenantId: string;

  @ApiProperty({ description: 'Supervisor user ID' })
  @IsString()
  supervisorId: string;

  @ApiProperty({ description: 'Invoice amount' })
  @IsNumber()
  amount: number;

  @ApiProperty({ enum: InvoiceStatus, description: 'Invoice status' })
  @IsEnum(InvoiceStatus)
  status: InvoiceStatus;

  @ApiProperty({ description: 'Due date', required: false })
  @IsOptional()
  @IsDate()
  dueDate?: Date;

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}