import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNotEmpty } from 'class-validator';

export class ApproveQuoteRequest {
  @ApiProperty({
    description: 'Quote ID to approve',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  quoteId: string;
}