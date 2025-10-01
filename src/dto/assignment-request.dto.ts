import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, IsNotEmpty } from 'class-validator';

export class DeclineAssignmentRequest {
  @ApiProperty({ description: 'Reason for declining the assignment', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReassignTicketRequest {
  @ApiProperty({ description: 'ID of the new technician to assign' })
  @IsUUID()
  @IsNotEmpty()
  technicianId: string;

  @ApiProperty({ description: 'Notes for the reassignment', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CancelAssignmentRequest {
  @ApiProperty({ description: 'Reason for cancelling the assignment', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}