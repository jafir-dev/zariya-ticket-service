import {
  IsOptional,
  IsEnum,
  IsString,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MaterialRequestStatus } from '../entities/material-request.entity';
import { Type } from 'class-transformer';

export class MaterialRequestQueryDto {
  @ApiProperty({
    enum: MaterialRequestStatus,
    description: 'Filter by status',
    required: false
  })
  @IsOptional()
  @IsEnum(MaterialRequestStatus)
  status?: MaterialRequestStatus;

  @ApiProperty({
    description: 'Filter by ticket ID',
    required: false
  })
  @IsOptional()
  @IsString()
  ticketId?: string;

  @ApiProperty({
    description: 'Filter by requester ID',
    required: false
  })
  @IsOptional()
  @IsString()
  requestedBy?: string;

  @ApiProperty({
    description: 'Page number',
    default: 1,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Items per page',
    default: 20,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}