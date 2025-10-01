import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class TicketLocationDto {
  @ApiProperty({ description: 'Property ID', example: 'prop-123' })
  @IsString()
  @IsNotEmpty()
  propertyId: string;

  @ApiProperty({ description: 'Property name', example: 'Sunset Apartments' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  propertyName: string;

  @ApiProperty({
    description: 'Unit number',
    example: 'A101',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  unitNumber?: string;

  @ApiProperty({
    description: 'Floor number',
    example: '3',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  floor?: string;

  @ApiProperty({
    description: 'Area within property',
    example: 'Kitchen',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  area?: string;
}