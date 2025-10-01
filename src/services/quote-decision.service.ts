import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { ApproveQuoteRequest } from '../dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../dto/decline-quote.dto';
import { QuoteDecisionResponse } from '../dto/quote-decision-response.dto';
import { UserRole } from '../entities/user.entity';
import { TicketStatus } from '../entities/ticket.entity';
import { QuoteStatus } from '../entities/quote.entity';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class QuoteDecisionService {
  private readonly logger = new Logger(QuoteDecisionService.name);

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

  async approveQuote(ticketId: string, request: ApproveQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse> {
    return await this.makeQuoteDecision(ticketId, request.quoteId, tenantId, QuoteStatus.APPROVED);
  }

  async declineQuote(ticketId: string, request: DeclineQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse> {
    return await this.makeQuoteDecision(ticketId, request.quoteId, tenantId, QuoteStatus.DECLINED, request.reason);
  }

  private async makeQuoteDecision(
    ticketId: string,
    quoteId: string,
    tenantId: string,
    decision: QuoteStatus,
    reason?: string
  ): Promise<QuoteDecisionResponse> {
    // Performance monitoring start
    const startTime = Date.now();
    const operationId = `quote-decision-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    this.logger.log(`[${operationId}] Starting quote decision process for ticket ${ticketId}, quote ${quoteId}, decision: ${decision}`);

    try {
      // Validate ticket exists
      const validationStartTime = Date.now();
      const ticket = await this.ticketRepository.findOne({
        where: { id: ticketId },
      });
      const validationTime = Date.now() - validationStartTime;
      this.logger.debug(`[${operationId}] Ticket validation took ${validationTime}ms`);

    if (!ticket) {
      this.logger.warn(`[${operationId}] Ticket not found: ${ticketId}`);
      throw new NotFoundException('Ticket not found');
    }

    // Validate quote exists and belongs to this ticket
    const quoteValidationStartTime = Date.now();
    const quote = await this.quoteRepository.findOne({
      where: { id: quoteId, ticketId },
    });
    const quoteValidationTime = Date.now() - quoteValidationStartTime;
    this.logger.debug(`[${operationId}] Quote validation took ${quoteValidationTime}ms`);

    if (!quote) {
      this.logger.warn(`[${operationId}] Quote not found for ticket: ${ticketId}, quote: ${quoteId}`);
      throw new NotFoundException('Quote not found for this ticket');
    }

    // Validate quote is in PENDING status
    if (quote.status !== QuoteStatus.PENDING) {
      this.logger.warn(`[${operationId}] Quote not in PENDING status: ${quote.status}`);
      throw new BadRequestException('Quote can only be approved or declined when in PENDING status');
    }

    // Validate quote has not expired
    if (quote.expiresAt && quote.expiresAt < new Date()) {
      this.logger.warn(`[${operationId}] Quote expired on: ${quote.expiresAt}`);
      throw new BadRequestException('Quote has expired and can no longer be approved or declined');
    }

    // Validate ticket is in PENDING_QUOTE_APPROVAL status
    if (ticket.status !== TicketStatus.PENDING_QUOTE_APPROVAL) {
      this.logger.warn(`[${operationId}] Ticket not in PENDING_QUOTE_APPROVAL status: ${ticket.status}`);
      throw new BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to make quote decisions');
    }

    // Validate tenant is the ticket creator
    if (ticket.creatorId !== tenantId) {
      this.logger.warn(`[${operationId}] Tenant ${tenantId} not creator of ticket ${ticketId}`);
      throw new ForbiddenException('Only the ticket creator can approve or decline quotes');
    }

    // Validate user is a tenant
    const userValidationStartTime = Date.now();
    const user = await this.userRepository.findOne({
      where: { id: tenantId },
    });
    const userValidationTime = Date.now() - userValidationStartTime;
    this.logger.debug(`[${operationId}] User validation took ${userValidationTime}ms`);

    if (!user || user.role !== UserRole.TENANT) {
      this.logger.warn(`[${operationId}] User ${tenantId} not found or not a tenant`);
      throw new ForbiddenException('Only tenants can approve or decline quotes');
    }

    // Update quote status and metadata
    const quoteUpdateStartTime = Date.now();
    quote.status = decision;
    quote.approvedAt = new Date();
    quote.approvedBy = tenantId;

    if (reason) {
      quote.description = `${quote.description}\n\nDecline Reason: ${reason}`;
    }

    await this.quoteRepository.save(quote);
    const quoteUpdateTime = Date.now() - quoteUpdateStartTime;
    this.logger.debug(`[${operationId}] Quote update took ${quoteUpdateTime}ms`);

    // Update ticket status based on decision
    const ticketUpdateStartTime = Date.now();
    const newTicketStatus = decision === QuoteStatus.APPROVED
      ? TicketStatus.QUOTE_APPROVED
      : TicketStatus.QUOTE_DECLINED;

    ticket.status = newTicketStatus;
    await this.ticketRepository.save(ticket);
    const ticketUpdateTime = Date.now() - ticketUpdateStartTime;
    this.logger.debug(`[${operationId}] Ticket update took ${ticketUpdateTime}ms`);

    // Send notifications (placeholder - will be implemented in notification service integration)
    const notificationStartTime = Date.now();
    const notificationsSent = await this.sendDecisionNotifications(ticket, quote, decision, user);
    const notificationTime = Date.now() - notificationStartTime;
    this.logger.debug(`[${operationId}] Notification sending took ${notificationTime}ms`);

    const totalTime = Date.now() - startTime;
    this.logger.log(`[${operationId}] Quote decision completed successfully in ${totalTime}ms | Decision: ${decision} | Quote: $${quote.totalCost} | Notifications: ${notificationsSent.length}`);

    return {
      success: true,
      ticketId: ticket.id,
      newStatus: newTicketStatus,
      quoteStatus: decision,
      updatedAt: quote.updatedAt,
      notificationsSent,
      performanceMetrics: {
        totalTime,
        validationTime: validationTime + quoteValidationTime + userValidationTime,
        updateTime: quoteUpdateTime + ticketUpdateTime,
        notificationTime,
      },
    };
    } catch (error) {
      const totalTime = Date.now() - startTime;
      this.logger.error(`[${operationId}] Quote decision failed after ${totalTime}ms | Error: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async sendDecisionNotifications(
    ticket: Ticket,
    quote: Quote,
    decision: QuoteStatus,
    tenant: User
  ): Promise<string[]> {
    const notificationsSent: string[] = [];
    const notificationServiceUrl = this.configService.get<string>('NOTIFICATION_SERVICE_URL', 'http://localhost:3003');

    try {
      // Get supervisor details
      let supervisor = null;
      if (ticket.supervisorId) {
        supervisor = await this.userRepository.findOne({
          where: { id: ticket.supervisorId },
        });
      }

      // Send to supervisor
      if (supervisor) {
        const notificationPayload = {
          userId: supervisor.id,
          type: decision === QuoteStatus.APPROVED ? 'QUOTE_APPROVED' : 'QUOTE_DECLINED',
          title: decision === QuoteStatus.APPROVED ? 'Quote Approved' : 'Quote Declined',
          message: decision === QuoteStatus.APPROVED
            ? `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has been approved by ${tenant.firstName} ${tenant.lastName}.`
            : `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has been declined by ${tenant.firstName} ${tenant.lastName}.`,
          data: {
            ticketId: ticket.id,
            ticketTitle: ticket.title,
            quoteAmount: quote.totalCost,
            tenantName: `${tenant.firstName} ${tenant.lastName}`,
            reason: decision === QuoteStatus.DECLINED ? quote.description.split('Decline Reason: ')[1] : null,
            action: decision === QuoteStatus.APPROVED ? 'VIEW_TICKET' : 'CREATE_NEW_QUOTE',
          },
          channels: ['in_app', 'email'],
          priority: decision === QuoteStatus.DECLINED ? 'HIGH' : 'MEDIUM',
          relatedEntityId: ticket.id,
          relatedEntityType: 'TICKET',
        };

        await this.httpService.post(`${notificationServiceUrl}/api/notifications`, notificationPayload).toPromise();
        if (!notificationsSent.includes('email')) notificationsSent.push('email');
        if (!notificationsSent.includes('in_app')) notificationsSent.push('in_app');
      }

      // Send confirmation to tenant
      const tenantConfirmationPayload = {
        userId: tenant.id,
        type: decision === QuoteStatus.APPROVED ? 'QUOTE_APPROVAL_CONFIRMATION' : 'QUOTE_DECLINE_CONFIRMATION',
        title: decision === QuoteStatus.APPROVED ? 'Quote Approval Confirmed' : 'Quote Decline Confirmed',
        message: decision === QuoteStatus.APPROVED
          ? `Your approval for the quote of $${quote.totalCost.toFixed(2)} has been confirmed. Work will begin shortly.`
          : `Your decline for the quote of $${quote.totalCost.toFixed(2)} has been confirmed.`,
        data: {
          ticketId: ticket.id,
          ticketTitle: ticket.title,
          quoteAmount: quote.totalCost,
          decision: decision.toLowerCase(),
          action: 'VIEW_TICKET',
        },
        channels: ['in_app', 'email', 'push'],
        priority: 'MEDIUM',
        relatedEntityId: quote.id,
        relatedEntityType: 'QUOTE',
      };

      await this.httpService.post(`${notificationServiceUrl}/api/notifications`, tenantConfirmationPayload).toPromise();
      if (!notificationsSent.includes('email')) notificationsSent.push('email');
      if (!notificationsSent.includes('in_app')) notificationsSent.push('in_app');
      if (!notificationsSent.includes('push')) notificationsSent.push('push');

      console.log(`Quote ${decision.toLowerCase()} notification sent for ticket ${ticket.id}`);
    } catch (error) {
      console.error('Failed to send quote decision notifications:', error);
      // Don't throw error - continue with the quote decision process
    }

    return notificationsSent;
  }
}