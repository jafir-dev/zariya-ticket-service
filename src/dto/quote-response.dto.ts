import { ApiProperty } from '@nestjs/swagger';
import { QuoteStatus } from '../entities/quote.entity';

export class QuoteResponse {
  @ApiProperty({ description: 'Quote unique identifier' })
  id: string;

  @ApiProperty({ description: 'Associated ticket ID' })
  ticketId: string;

  @ApiProperty({ description: 'Labor cost' })
  laborCost: number;

  @ApiProperty({ description: 'Material cost' })
  materialCost: number;

  @ApiProperty({ description: 'Total cost (labor + material)' })
  totalCost: number;

  @ApiProperty({ description: 'Quote description' })
  description: string;

  @ApiProperty({ enum: QuoteStatus, description: 'Quote status' })
  status: QuoteStatus;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Approval timestamp', required: false })
  approvedAt?: Date;

  @ApiProperty({ description: 'ID of user who approved/declined the quote', required: false })
  approvedBy?: string;

  @ApiProperty({ description: 'Quote expiration date', required: false })
  expiresAt?: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}