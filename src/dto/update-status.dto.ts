import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsArray, IsUrl, MaxLength, MinLength } from 'class-validator';
import { TicketStatus } from '../entities/ticket.entity';

export class UpdateTicketStatusRequest {
  @ApiProperty({
    enum: [TicketStatus.IN_PROGRESS, TicketStatus.COMPLETED],
    description: 'New ticket status',
  })
  @IsEnum([TicketStatus.IN_PROGRESS, TicketStatus.COMPLETED])
  status: TicketStatus.IN_PROGRESS | TicketStatus.COMPLETED;

  @ApiProperty({
    description: 'Completion notes',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'Completion notes must be at least 10 characters long' })
  @MaxLength(2000, { message: 'Completion notes cannot exceed 2000 characters' })
  completionNotes?: string;

  @ApiProperty({
    description: 'Final media file URLs for completion',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsUrl({}, { each: true, message: 'Each media file URL must be a valid URL' })
  @MaxLength(10, { message: 'Maximum 10 media files allowed' })
  finalMediaFiles?: string[];
}

export class TicketStatusUpdateResponse {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Ticket ID' })
  ticketId: string;

  @ApiProperty({ enum: TicketStatus, description: 'New ticket status' })
  newStatus: TicketStatus;

  @ApiProperty({ description: 'Update timestamp' })
  updatedAt: Date;

  @ApiProperty({
    description: 'IDs of sent notifications',
    required: false,
    type: [String],
  })
  notificationsSent?: string[];
}