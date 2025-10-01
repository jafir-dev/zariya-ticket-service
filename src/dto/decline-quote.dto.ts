import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNotEmpty, MaxLength } from 'class-validator';

export class DeclineQuoteRequest {
  @ApiProperty({
    description: 'Quote ID to decline',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  quoteId: string;

  @ApiProperty({
    description: 'Optional reason for declining the quote',
    example: 'The quote is too expensive for my budget',
    required: false
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}