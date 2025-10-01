import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min, Max, MinLength, MaxLength } from 'class-validator';

export class CreateQuoteRequest {
  @ApiProperty({
    description: 'Labor cost for the quote',
    example: 150.00,
    minimum: 0,
    maximum: 999999.99,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Labor cost cannot be negative' })
  @Max(999999.99, { message: 'Labor cost cannot exceed $999,999.99' })
  laborCost: number;

  @ApiProperty({
    description: 'Material cost for the quote',
    example: 75.50,
    minimum: 0,
    maximum: 999999.99,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Material cost cannot be negative' })
  @Max(999999.99, { message: 'Material cost cannot exceed $999,999.99' })
  materialCost: number;

  @ApiProperty({
    description: 'Detailed description of the work and materials',
    example: 'Repair leaking kitchen faucet including new faucet assembly, plumber putty, and 1 hour labor',
    maxLength: 2000,
  })
  @IsString()
  @MinLength(10, { message: 'Description must be at least 10 characters long' })
  @MaxLength(2000, { message: 'Description cannot exceed 2000 characters' })
  description: string;
}