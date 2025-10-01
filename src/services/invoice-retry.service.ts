import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InvoiceService } from './invoice.service';

@Injectable()
export class InvoiceRetryService {
  private readonly logger = new Logger(InvoiceRetryService.name);
  private readonly maxRetries = 3;
  private readonly retryDelay = 5 * 60 * 1000; // 5 minutes

  constructor(private readonly invoiceService: InvoiceService) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleFailedInvoiceGenerations() {
    try {
      this.logger.log('Checking for failed invoice generations...');

      // In a real implementation, you would query for tickets that should have invoices
      // but don't due to previous failures
      // For now, this is a placeholder for the retry logic

      // Example implementation:
      // const failedTickets = await this.findTicketsNeedingInvoiceRetry();
      // for (const ticket of failedTickets) {
      //   await this.retryInvoiceGeneration(ticket);
      // }

    } catch (error) {
      this.logger.error('Error in failed invoice generation retry:', error);
    }
  }

  async retryInvoiceGeneration(ticketId: string, attempt: number = 1): Promise<void> {
    try {
      if (attempt > this.maxRetries) {
        this.logger.error(`Max retries reached for invoice generation for ticket ${ticketId}`);
        // Notify administrators of the failure
        return;
      }

      this.logger.log(`Attempting invoice generation retry ${attempt} for ticket ${ticketId}`);

      await this.invoiceService.generateInvoiceForCompletedTicket(ticketId);
      this.logger.log(`Invoice generation retry ${attempt} succeeded for ticket ${ticketId}`);

    } catch (error) {
      this.logger.error(`Invoice generation retry ${attempt} failed for ticket ${ticketId}:`, error);

      // Exponential backoff
      const delay = this.retryDelay * Math.pow(2, attempt - 1);
      setTimeout(() => {
        this.retryInvoiceGeneration(ticketId, attempt + 1);
      }, delay);
    }
  }

  // Helper method to find tickets that need invoice retry
  private async findTicketsNeedingInvoiceRetry(): Promise<Array<{ id: string, retryCount: number }>> {
    // This would query for:
    // 1. Completed tickets with approved quotes
    // 2. No invoice generated
    // 3. Within retry window
    // Implementation depends on your database schema and requirements

    return [];
  }
}