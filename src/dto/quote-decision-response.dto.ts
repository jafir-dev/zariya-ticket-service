import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsArray, IsDate, IsEnum, IsNumber, IsObject } from 'class-validator';
import { TicketStatus } from '../entities/ticket.entity';
import { QuoteStatus } from '../entities/quote.entity';

export class QuoteDecisionResponse {
  @ApiProperty({ description: 'Success status of the operation' })
  @IsBoolean()
  success: boolean;

  @ApiProperty({ description: 'Ticket ID associated with the quote' })
  @IsString()
  ticketId: string;

  @ApiProperty({ enum: TicketStatus, description: 'New ticket status after decision' })
  @IsEnum(TicketStatus)
  newStatus: TicketStatus;

  @ApiProperty({ enum: QuoteStatus, description: 'New quote status after decision' })
  @IsEnum(QuoteStatus)
  quoteStatus: QuoteStatus;

  @ApiProperty({ description: 'Timestamp of the decision' })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({
    description: 'List of notification channels where the decision was sent',
    example: ['email', 'push_notification']
  })
  @IsArray()
  @IsString({ each: true })
  notificationsSent: string[];

  @ApiProperty({
    description: 'Performance metrics for the quote decision operation',
    required: false
  })
  @IsObject()
  performanceMetrics?: {
    totalTime: number;
    validationTime: number;
    updateTime: number;
    notificationTime: number;
  };
}