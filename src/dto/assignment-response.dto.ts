import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsUUID, IsDate, IsNumber } from 'class-validator';
import { AssignmentStatus } from '../entities/assignment.entity';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';

export class AssignmentTicketResponse {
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
}

export class AssignmentUserResponse {
  @ApiProperty({ description: 'User ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'User email' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'User first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'User last name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'User role' })
  @IsString()
  role: string;
}

export class AssignmentResponse {
  @ApiProperty({ description: 'Assignment ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Assignment status' })
  @IsEnum(AssignmentStatus)
  status: AssignmentStatus;

  @ApiProperty({ description: 'Assignment notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Assignment creation timestamp' })
  @IsDate()
  createdAt: Date;

  @ApiProperty({ description: 'Assignment update timestamp' })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({ description: 'Associated ticket' })
  ticket: AssignmentTicketResponse;

  @ApiProperty({ description: 'Supervisor who made the assignment' })
  supervisor: AssignmentUserResponse;

  @ApiProperty({ description: 'Assigned technician' })
  technician: AssignmentUserResponse;
}

export class AssignmentListResponse {
  @ApiProperty({ description: 'Array of assignments' })
  assignments: AssignmentResponse[];

  @ApiProperty({ description: 'Total count of assignments' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class AssignmentHistoryResponse {
  @ApiProperty({ description: 'Array of historical assignments' })
  assignments: AssignmentResponse[];

  @ApiProperty({ description: 'Total count of assignments' })
  total: number;

  @ApiProperty({ description: 'Assignment statistics' })
  stats: {
    total: number;
    completed: number;
    declined: number;
    avgCompletionTime: number;
  };

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class TechnicianStatsResponse {
  @ApiProperty({ description: 'Total number of assignments' })
  @IsNumber()
  total: number;

  @ApiProperty({ description: 'Number of completed assignments' })
  @IsNumber()
  completed: number;

  @ApiProperty({ description: 'Number of declined assignments' })
  @IsNumber()
  declined: number;

  @ApiProperty({ description: 'Average completion time in hours' })
  @IsNumber()
  avgCompletionTime: number;

  @ApiProperty({ description: 'Completion rate percentage' })
  @IsNumber()
  completionRate: number;

  @ApiProperty({ description: 'Current active assignments count' })
  @IsNumber()
  activeAssignments: number;
}