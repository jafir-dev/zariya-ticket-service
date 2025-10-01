import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, IsNotEmpty } from 'class-validator';

export class AssignTechnicianRequest {
  @ApiProperty({ description: 'ID of the technician to assign' })
  @IsUUID()
  @IsNotEmpty()
  @IsString()
  technicianId: string;

  @ApiProperty({ description: 'Assignment notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AssignTechnicianResponse {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Ticket ID' })
  @IsUUID()
  ticketId: string;

  @ApiProperty({ description: 'Assigned technician ID' })
  @IsUUID()
  technicianId: string;

  @ApiProperty({ description: 'Technician name' })
  @IsString()
  technicianName: string;

  @ApiProperty({ description: 'Assignment timestamp' })
  assignedAt: Date;

  @ApiProperty({ description: 'New ticket status' })
  @IsString()
  status: string;

  @ApiProperty({ description: 'Assignment notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class TechnicianResponse {
  @ApiProperty({ description: 'Technician ID' })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Technician first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Technician last name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Technician email' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Number of active assignments' })
  @IsString()
  activeAssignments: number;

  @ApiProperty({ description: 'Technician availability status' })
  @IsString()
  availability: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
}

export class TechnicianListResponse {
  @ApiProperty({ description: 'Array of available technicians' })
  technicians: TechnicianResponse[];

  @ApiProperty({ description: 'Total count of technicians' })
  total: number;
}