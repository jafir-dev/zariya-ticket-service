import { ApiProperty } from '@nestjs/swagger';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { IsOptional, IsEnum, IsNumber, Min, Max } from 'class-validator';

export class TechnicianTicketQueryDto {
  @ApiProperty({ description: 'Page number', required: false, default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ description: 'Number of items per page', required: false, default: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiProperty({ enum: TicketStatus, description: 'Filter by status', required: false })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiProperty({ enum: TicketPriority, description: 'Filter by priority', required: false })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiProperty({ description: 'Filter by category', required: false })
  @IsOptional()
  category?: string;

  @ApiProperty({ description: 'Filter by property ID', required: false })
  @IsOptional()
  propertyId?: string;

  @ApiProperty({ description: 'Sort field', required: false, default: 'createdAt' })
  @IsOptional()
  sortBy?: string = 'createdAt';

  @ApiProperty({ description: 'Sort order', required: false, default: 'DESC' })
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

export class TechnicianTicketResponse {
  @ApiProperty({ description: 'Ticket unique identifier' })
  id: string;

  @ApiProperty({ description: 'Ticket title' })
  title: string;

  @ApiProperty({ description: 'Detailed description of the issue' })
  description: string;

  @ApiProperty({ enum: TicketStatus, description: 'Current ticket status' })
  status: TicketStatus;

  @ApiProperty({ enum: TicketPriority, description: 'Ticket priority level' })
  priority: TicketPriority;

  @ApiProperty({ description: 'Ticket category', required: false })
  category?: string;

  @ApiProperty({ description: 'Creator information' })
  creator: {
    id: string;
    name: string;
    email: string;
  };

  @ApiProperty({ description: 'Property information' })
  property: {
    id: string;
    name: string;
    unitNumber?: string;
    floor?: string;
    area?: string;
  };

  @ApiProperty({ description: 'Supervisor information' })
  supervisor: {
    id: string;
    name: string;
    email: string;
  };

  @ApiProperty({ description: 'Assignment information' })
  assignment?: {
    id: string;
    assignedAt: Date;
    status: string;
    notes?: string;
  };

  @ApiProperty({ description: 'Media files count' })
  mediaFilesCount: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class TechnicianTicketListResponse {
  @ApiProperty({ description: 'Array of tickets assigned to technician' })
  tickets: TechnicianTicketResponse[];

  @ApiProperty({ description: 'Pagination information' })
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}