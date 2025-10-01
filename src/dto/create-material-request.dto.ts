import {
  IsString,
  IsOptional,
  IsNumber,
  Max,
  Min,
  IsDecimal,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMaterialRequestDto {
  @ApiProperty({ description: 'Associated ticket ID' })
  @IsString()
  ticketId: string;

  @ApiProperty({ description: 'Material request title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Detailed description of materials needed', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Quantity needed', default: 1 })
  @IsNumber()
  @Max(999999.99)
  @Min(0.01)
  quantity: number = 1;

  @ApiProperty({ description: 'Unit of measurement' })
  @IsString()
  unit: string;

  @ApiProperty({ description: 'Unit price', required: false })
  @IsOptional()
  @IsNumber()
  @Max(999999.99)
  @Min(0)
  unitPrice?: number;

  @ApiProperty({ description: 'Total cost', required: false })
  @IsOptional()
  @IsNumber()
  @Max(99999999.99)
  @Min(0)
  totalCost?: number;

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}