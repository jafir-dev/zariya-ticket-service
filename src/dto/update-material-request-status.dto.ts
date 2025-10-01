import {
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MaterialRequestStatus } from '../entities/material-request.entity';

export class UpdateMaterialRequestStatusDto {
  @ApiProperty({
    enum: MaterialRequestStatus,
    description: 'New status for the material request'
  })
  @IsEnum(MaterialRequestStatus)
  status: MaterialRequestStatus;

  @ApiProperty({ description: 'Additional notes about the status change', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}