import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { QuoteStatus } from '../entities/quote.entity';
import { TicketStatus } from '../entities/ticket.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class QuoteExpirationService {
  private readonly logger = new Logger(QuoteExpirationService.name);

  constructor(
    @InjectRepository(Quote)
    private readonly quoteRepository: Repository<Quote>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Check for expired quotes every hour
   */
  @Cron('0 * * * *') // Run every hour at minute 0
  async handleQuoteExpiration() {
    this.logger.log('Starting quote expiration check...');

    try {
      const expiredQuotes = await this.findExpiredQuotes();

      if (expiredQuotes.length === 0) {
        this.logger.log('No expired quotes found');
        return;
      }

      this.logger.log(`Found ${expiredQuotes.length} expired quotes, processing...`);

      for (const quote of expiredQuotes) {
        await this.processExpiredQuote(quote);
      }

      this.logger.log(`Successfully processed ${expiredQuotes.length} expired quotes`);
    } catch (error) {
      this.logger.error('Error during quote expiration check:', error);
    }
  }

  /**
   * Find all quotes that have expired but are still in PENDING status
   */
  async findExpiredQuotes(): Promise<Quote[]> {
    const now = new Date();

    return await this.quoteRepository
      .createQueryBuilder('quote')
      .leftJoinAndSelect('quote.ticket', 'ticket')
      .where('quote.status = :status', { status: QuoteStatus.PENDING })
      .andWhere('quote.expiresAt IS NOT NULL')
      .andWhere('quote.expiresAt < :now', { now })
      .andWhere('ticket.status = :ticketStatus', { ticketStatus: TicketStatus.PENDING_QUOTE_APPROVAL })
      .getMany();
  }

  /**
   * Process a single expired quote
   */
  async processExpiredQuote(quote: Quote): Promise<void> {
    const operationId = `quote-expiration-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      this.logger.log(`[${operationId}] Processing expired quote ${quote.id} for ticket ${quote.ticketId}`);

      // Update quote status to EXPIRED
      quote.status = QuoteStatus.EXPIRED;
      await this.quoteRepository.save(quote);

      // Update ticket status to QUOTE_EXPIRED
      if (quote.ticket) {
        quote.ticket.status = TicketStatus.QUOTE_EXPIRED;
        await this.ticketRepository.save(quote.ticket);

        // Send notifications about quote expiration
        await this.sendExpirationNotifications(quote, quote.ticket);
      }

      this.logger.log(`[${operationId}] Successfully processed expired quote ${quote.id}`);
    } catch (error) {
      this.logger.error(`[${operationId}] Failed to process expired quote ${quote.id}:`, error);
      throw error;
    }
  }

  /**
   * Send notifications when a quote expires
   */
  private async sendExpirationNotifications(quote: Quote, ticket: Ticket): Promise<void> {
    const notificationServiceUrl = this.configService.get<string>('NOTIFICATION_SERVICE_URL', 'http://localhost:3003');

    try {
      // Get tenant details
      const tenant = await this.userRepository.findOne({
        where: { id: ticket.creatorId },
      });

      // Get supervisor details
      let supervisor = null;
      if (ticket.supervisorId) {
        supervisor = await this.userRepository.findOne({
          where: { id: ticket.supervisorId },
        });
      }

      // Notify supervisor about quote expiration
      if (supervisor) {
        const supervisorNotification = {
          userId: supervisor.id,
          type: 'QUOTE_EXPIRED',
          title: 'Quote Expired',
          message: `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has expired without tenant action.`,
          data: {
            ticketId: ticket.id,
            ticketTitle: ticket.title,
            quoteAmount: quote.totalCost,
            expirationDate: quote.expiresAt,
            action: 'CREATE_NEW_QUOTE',
          },
          channels: ['in_app', 'email'],
          priority: 'MEDIUM',
          relatedEntityId: ticket.id,
          relatedEntityType: 'TICKET',
        };

        await this.httpService.post(`${notificationServiceUrl}/api/notifications`, supervisorNotification).toPromise();
      }

      // Notify tenant about quote expiration
      if (tenant) {
        const tenantNotification = {
          userId: tenant.id,
          type: 'QUOTE_EXPIRED',
          title: 'Quote Expired',
          message: `The quote for ticket "${ticket.title}" has expired. Please contact your supervisor for a new quote.`,
          data: {
            ticketId: ticket.id,
            ticketTitle: ticket.title,
            quoteAmount: quote.totalCost,
            expirationDate: quote.expiresAt,
            action: 'CONTACT_SUPERVISOR',
          },
          channels: ['in_app', 'email', 'push'],
          priority: 'MEDIUM',
          relatedEntityId: quote.id,
          relatedEntityType: 'QUOTE',
        };

        await this.httpService.post(`${notificationServiceUrl}/api/notifications`, tenantNotification).toPromise();
      }

      this.logger.log(`Expiration notifications sent for quote ${quote.id}`);
    } catch (error) {
      this.logger.error(`Failed to send expiration notifications for quote ${quote.id}:`, error);
      // Don't throw error - expiration processing should continue
    }
  }

  /**
   * Manually check if a specific quote has expired
   */
  async checkQuoteExpiration(quoteId: string): Promise<boolean> {
    const quote = await this.quoteRepository.findOne({
      where: { id: quoteId },
    });

    if (!quote) {
      throw new Error('Quote not found');
    }

    return quote.expiresAt ? quote.expiresAt < new Date() : false;
  }

  /**
   * Set expiration date for a quote (default: 7 days from creation)
   */
  async setQuoteExpiration(quoteId: string, daysUntilExpiration: number = 7): Promise<void> {
    const quote = await this.quoteRepository.findOne({
      where: { id: quoteId },
    });

    if (!quote) {
      throw new Error('Quote not found');
    }

    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + daysUntilExpiration);

    quote.expiresAt = expirationDate;
    await this.quoteRepository.save(quote);

    this.logger.log(`Set expiration date for quote ${quoteId} to ${expirationDate}`);
  }
}