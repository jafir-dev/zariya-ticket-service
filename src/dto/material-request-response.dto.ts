import { ApiProperty } from '@nestjs/swagger';
import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';

export class MaterialRequestResponseDto {
  @ApiProperty({ description: 'Material request unique identifier' })
  id: string;

  @ApiProperty({ description: 'Associated ticket ID' })
  ticketId: string;

  @ApiProperty({ description: 'User who requested the materials' })
  requestedBy: string;

  @ApiProperty({ description: 'Material request title' })
  title: string;

  @ApiProperty({ description: 'Detailed description of materials needed', required: false })
  description?: string;

  @ApiProperty({ description: 'Quantity needed' })
  quantity: number;

  @ApiProperty({ description: 'Unit of measurement' })
  unit: string;

  @ApiProperty({ description: 'Unit price', required: false })
  unitPrice?: number;

  @ApiProperty({ description: 'Total cost', required: false })
  totalCost?: number;

  @ApiProperty({ enum: MaterialRequestStatus, description: 'Current request status' })
  status: MaterialRequestStatus;

  @ApiProperty({ description: 'Additional notes', required: false })
  notes?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;

  constructor(materialRequest: MaterialRequest) {
    this.id = materialRequest.id;
    this.ticketId = materialRequest.ticketId;
    this.requestedBy = materialRequest.requestedBy;
    this.title = materialRequest.title;
    this.description = materialRequest.description;
    this.quantity = materialRequest.quantity;
    this.unit = materialRequest.unit;
    this.unitPrice = materialRequest.unitPrice;
    this.totalCost = materialRequest.totalCost;
    this.status = materialRequest.status;
    this.notes = materialRequest.notes;
    this.createdAt = materialRequest.createdAt;
    this.updatedAt = materialRequest.updatedAt;
  }
}