import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';

export class UpdateTicketDto {
  @ApiProperty({
    description: 'Ticket title',
    required: false,
  })
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @ApiProperty({
    description: 'Detailed description of the issue',
    required: false,
  })
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  description?: string;

  @ApiProperty({
    enum: TicketStatus,
    description: 'Ticket status level',
    required: false,
  })
  @IsEnum(TicketStatus)
  @IsOptional()
  status?: TicketStatus;

  @ApiProperty({
    enum: TicketPriority,
    description: 'Ticket priority level',
    required: false,
  })
  @IsEnum(TicketPriority)
  @IsOptional()
  priority?: TicketPriority;

  @ApiProperty({
    description: 'Ticket category',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  category?: string;

  @ApiProperty({
    description: 'ID of assigned technician',
    required: false,
  })
  @IsString()
  @IsOptional()
  assigneeId?: string;

  @ApiProperty({
    description: 'OTP for completion verification',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(10)
  completionOtp?: string;
}