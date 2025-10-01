import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsArray, IsDate, IsUUID, IsNumber } from 'class-validator';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { AssignmentStatus } from '../entities/assignment.entity';

export class MediaFileResponse {
  @ApiProperty({ description: 'Media file ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'File name' })
  @IsString()
  filename: string;

  @ApiProperty({ description: 'File MIME type' })
  @IsString()
  mimeType: string;

  @ApiProperty({ description: 'File size in bytes' })
  @IsNumber()
  fileSize: number;

  @ApiProperty({ description: 'File category' })
  @IsString()
  category: string;

  @ApiProperty({ description: 'Storage path' })
  @IsString()
  storagePath: string;

  @ApiProperty({ description: 'Creation timestamp' })
  @IsDate()
  createdAt: Date;
}

export class TicketAssignmentResponse {
  @ApiProperty({ description: 'Assignment ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Assigned technician ID' })
  @IsUUID()
  technicianId: string;

  @ApiProperty({ description: 'Technician name' })
  @IsString()
  technicianName: string;

  @ApiProperty({ description: 'Assignment status' })
  @IsEnum(AssignmentStatus)
  status: AssignmentStatus;

  @ApiProperty({ description: 'Assignment notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Assignment timestamp' })
  @IsDate()
  assignedAt: Date;
}

export class SupervisorTicketResponse {
  @ApiProperty({ description: 'Ticket ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Ticket title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Ticket description' })
  @IsString()
  description: string;

  @ApiProperty({ enum: TicketStatus, description: 'Ticket status' })
  @IsEnum(TicketStatus)
  status: TicketStatus;

  @ApiProperty({ enum: TicketPriority, description: 'Ticket priority' })
  @IsEnum(TicketPriority)
  priority: TicketPriority;

  @ApiProperty({ description: 'Ticket category', required: false })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ description: 'Property ID' })
  @IsUUID()
  propertyId: string;

  @ApiProperty({ description: 'Property name' })
  @IsString()
  propertyName: string;

  @ApiProperty({ description: 'Unit number', required: false })
  @IsOptional()
  @IsString()
  unitNumber?: string;

  @ApiProperty({ description: 'Floor', required: false })
  @IsOptional()
  @IsString()
  floor?: string;

  @ApiProperty({ description: 'Area', required: false })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiProperty({ description: 'Creator ID' })
  @IsUUID()
  creatorId: string;

  @ApiProperty({ description: 'Creator name' })
  @IsString()
  creatorName: string;

  @ApiProperty({ description: 'Assigned technician ID', required: false })
  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @ApiProperty({ description: 'Assigned technician name', required: false })
  @IsOptional()
  @IsString()
  assigneeName?: string;

  @ApiProperty({ description: 'Supervisor ID' })
  @IsUUID()
  supervisorId: string;

  @ApiProperty({ description: 'Supervisor name' })
  @IsString()
  supervisorName: string;

  @ApiProperty({ description: 'Current assignment', required: false })
  @IsOptional()
  currentAssignment?: TicketAssignmentResponse;

  @ApiProperty({ description: 'Media files', type: [MediaFileResponse] })
  @IsArray()
  mediaFiles: MediaFileResponse[];

  @ApiProperty({ description: 'Creation timestamp' })
  @IsDate()
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @IsDate()
  updatedAt: Date;
}

export class SupervisorTicketListResponse {
  @ApiProperty({ description: 'Array of tickets' })
  @IsArray()
  tickets: SupervisorTicketResponse[];

  @ApiProperty({ description: 'Total count of tickets' })
  @IsNumber()
  total: number;

  @ApiProperty({ description: 'Current page number' })
  @IsNumber()
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  @IsNumber()
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  @IsNumber()
  totalPages: number;
}