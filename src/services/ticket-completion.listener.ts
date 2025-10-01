import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InvoiceService } from './invoice.service';

@Injectable()
export class TicketCompletionListener {
  private readonly logger = new Logger(TicketCompletionListener.name);

  constructor(private readonly invoiceService: InvoiceService) {}

  @OnEvent('ticket.completed')
  async handleTicketCompletion(payload: TicketCompletedEvent) {
    try {
      this.logger.log(`Received ticket completion event for ticket ${payload.ticketId}`);

      // Generate invoice only if the ticket has an approved quote
      if (payload.hasApprovedQuote) {
        await this.invoiceService.generateInvoiceForCompletedTicket(payload.ticketId);
        this.logger.log(`Successfully generated invoice for completed ticket ${payload.ticketId}`);
      } else {
        this.logger.log(`Skipping invoice generation for ticket ${payload.ticketId} - no approved quote`);
      }
    } catch (error) {
      this.logger.error(`Error handling ticket completion for ticket ${payload.ticketId}:`, error);
      // Don't throw - we don't want to fail the ticket completion because of invoice issues
      // Consider implementing retry logic or dead letter queue for failed invoice generations
    }
  }
}

export interface TicketCompletedEvent {
  ticketId: string;
  completedBy: string;
  completedAt: Date;
  hasApprovedQuote: boolean;
}