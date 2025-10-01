import { ApiProperty } from '@nestjs/swagger';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { MediaFile } from '../entities/media-file.entity';

export class TicketLocationResponse {
  @ApiProperty({ description: 'Property ID' })
  propertyId: string;

  @ApiProperty({ description: 'Property name' })
  propertyName: string;

  @ApiProperty({ description: 'Unit number', required: false })
  unitNumber?: string;

  @ApiProperty({ description: 'Floor number', required: false })
  floor?: string;

  @ApiProperty({ description: 'Area within property', required: false })
  area?: string;
}

export class MediaFileResponse {
  @ApiProperty({ description: 'Media file unique identifier' })
  id: string;

  @ApiProperty({ description: 'Original filename' })
  originalFilename: string;

  @ApiProperty({ description: 'MIME type' })
  mimeType: string;

  @ApiProperty({ description: 'File size in bytes' })
  fileSize: number;

  @ApiProperty({ description: 'Media file category' })
  category: string;

  @ApiProperty({ description: 'Upload timestamp' })
  createdAt: Date;
}

export class UserSummaryResponse {
  @ApiProperty({ description: 'User unique identifier' })
  id: string;

  @ApiProperty({ description: 'User email address' })
  email: string;

  @ApiProperty({ description: 'User full name' })
  fullName: string;

  @ApiProperty({ description: 'User role' })
  role: string;
}

export class TicketResponse {
  @ApiProperty({ description: 'Ticket unique identifier' })
  id: string;

  @ApiProperty({ description: 'Ticket title' })
  title: string;

  @ApiProperty({ description: 'Detailed description of the issue' })
  description: string;

  @ApiProperty({ description: 'Current ticket status' })
  status: TicketStatus;

  @ApiProperty({ description: 'Ticket priority level' })
  priority: TicketPriority;

  @ApiProperty({ description: 'Ticket category', required: false })
  category?: string;

  @ApiProperty({ description: 'Ticket location information' })
  location: TicketLocationResponse;

  @ApiProperty({ description: 'User who created the ticket' })
  creator: UserSummaryResponse;

  @ApiProperty({ description: 'Assigned technician', required: false })
  assignee?: UserSummaryResponse;

  @ApiProperty({ description: 'Responsible supervisor' })
  supervisor: UserSummaryResponse;

  @ApiProperty({ description: 'Associated media files' })
  mediaFiles: MediaFileResponse[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}