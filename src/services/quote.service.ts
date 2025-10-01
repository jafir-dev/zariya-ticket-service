import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { QuoteResponse } from '../dto/quote-response.dto';
import { CreateQuoteRequest } from '../dto/create-quote.dto';
import { ApproveQuoteRequest } from '../dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../dto/decline-quote.dto';
import { QuoteDecisionResponse } from '../dto/quote-decision-response.dto';
import { UserRole } from '../entities/user.entity';
import { TicketStatus } from '../entities/ticket.entity';
import { QuoteStatus } from '../entities/quote.entity';

@Injectable()
export class QuoteService {
  constructor(
    @InjectRepository(Quote)
    private readonly quoteRepository: Repository<Quote>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createQuote(ticketId: string, request: CreateQuoteRequest, supervisorId: string): Promise<QuoteResponse> {
    // Validate ticket exists and belongs to supervisor
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
      relations: ['supervisor'],
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    // Verify supervisor owns the ticket
    if (ticket.supervisorId !== supervisorId) {
      throw new ForbiddenException('You can only create quotes for tickets you supervise');
    }

    // Validate ticket status allows quote creation
    const validStatuses = [TicketStatus.ASSIGNED, TicketStatus.IN_PROGRESS];
    if (!validStatuses.includes(ticket.status)) {
      throw new BadRequestException(`Quote creation only allowed for tickets with status: ${validStatuses.join(', ')}`);
    }

    // Check if quote already exists for this ticket
    const existingQuote = await this.quoteRepository.findOne({
      where: { ticketId },
    });

    if (existingQuote) {
      throw new BadRequestException('A quote already exists for this ticket');
    }

    // Calculate total cost
    const totalCost = request.laborCost + request.materialCost;

    // Set expiration date (default: 7 days from creation)
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 7);

    // Create and save quote
    const quote = this.quoteRepository.create({
      ticketId,
      laborCost: request.laborCost,
      materialCost: request.materialCost,
      totalCost,
      description: request.description,
      status: QuoteStatus.PENDING,
      expiresAt: expirationDate,
    });

    const savedQuote = await this.quoteRepository.save(quote);

    // Update ticket status to PENDING_QUOTE_APPROVAL
    ticket.status = TicketStatus.PENDING_QUOTE_APPROVAL;
    await this.ticketRepository.save(ticket);

    return this.mapToResponse(savedQuote);
  }

  async getQuote(ticketId: string, userId: string): Promise<QuoteResponse> {
    // Verify user has access to this ticket
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    // Check if user is authorized to view this quote
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Allow access if user is ticket creator, supervisor, or assigned technician
    const hasAccess =
      ticket.creatorId === userId ||
      ticket.supervisorId === userId ||
      ticket.assigneeId === userId ||
      user.role === UserRole.ADMIN;

    if (!hasAccess) {
      throw new ForbiddenException('You do not have permission to view this quote');
    }

    const quote = await this.quoteRepository.findOne({
      where: { ticketId },
    });

    if (!quote) {
      throw new NotFoundException('Quote not found for this ticket');
    }

    return this.mapToResponse(quote);
  }

  async getQuoteByTicketId(ticketId: string): Promise<Quote | null> {
    return await this.quoteRepository.findOne({
      where: { ticketId },
    });
  }

  async approveQuote(ticketId: string, request: ApproveQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse> {
    // Validate ticket exists
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    // Validate quote exists and belongs to this ticket
    const quote = await this.quoteRepository.findOne({
      where: { id: request.quoteId, ticketId },
    });

    if (!quote) {
      throw new NotFoundException('Quote not found for this ticket');
    }

    // Validate quote is in PENDING status
    if (quote.status !== QuoteStatus.PENDING) {
      throw new BadRequestException('Quote can only be approved when in PENDING status');
    }

    // Validate ticket is in PENDING_QUOTE_APPROVAL status
    if (ticket.status !== TicketStatus.PENDING_QUOTE_APPROVAL) {
      throw new BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to approve quotes');
    }

    // Validate tenant is the ticket creator
    if (ticket.creatorId !== tenantId) {
      throw new ForbiddenException('Only the ticket creator can approve quotes');
    }

    // Validate user is a tenant
    const user = await this.userRepository.findOne({
      where: { id: tenantId },
    });

    if (!user || user.role !== UserRole.TENANT) {
      throw new ForbiddenException('Only tenants can approve quotes');
    }

    // Update quote status and metadata
    quote.status = QuoteStatus.APPROVED;
    quote.approvedAt = new Date();
    quote.approvedBy = tenantId;

    await this.quoteRepository.save(quote);

    // Update ticket status to QUOTE_APPROVED
    ticket.status = TicketStatus.QUOTE_APPROVED;
    await this.ticketRepository.save(ticket);

    // Send notifications (placeholder - will be implemented in notification service integration)
    const notificationsSent = await this.sendDecisionNotifications(ticket, quote, QuoteStatus.APPROVED, user);

    return {
      success: true,
      ticketId: ticket.id,
      newStatus: TicketStatus.QUOTE_APPROVED,
      quoteStatus: QuoteStatus.APPROVED,
      updatedAt: quote.updatedAt,
      notificationsSent,
    };
  }

  async declineQuote(ticketId: string, request: DeclineQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse> {
    // Validate ticket exists
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    // Validate quote exists and belongs to this ticket
    const quote = await this.quoteRepository.findOne({
      where: { id: request.quoteId, ticketId },
    });

    if (!quote) {
      throw new NotFoundException('Quote not found for this ticket');
    }

    // Validate quote is in PENDING status
    if (quote.status !== QuoteStatus.PENDING) {
      throw new BadRequestException('Quote can only be declined when in PENDING status');
    }

    // Validate ticket is in PENDING_QUOTE_APPROVAL status
    if (ticket.status !== TicketStatus.PENDING_QUOTE_APPROVAL) {
      throw new BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to decline quotes');
    }

    // Validate tenant is the ticket creator
    if (ticket.creatorId !== tenantId) {
      throw new ForbiddenException('Only the ticket creator can decline quotes');
    }

    // Validate user is a tenant
    const user = await this.userRepository.findOne({
      where: { id: tenantId },
    });

    if (!user || user.role !== UserRole.TENANT) {
      throw new ForbiddenException('Only tenants can decline quotes');
    }

    // Update quote status and metadata
    quote.status = QuoteStatus.DECLINED;
    quote.approvedAt = new Date();
    quote.approvedBy = tenantId;

    // Add decline reason to description if provided
    if (request.reason) {
      quote.description = `${quote.description}\n\nDecline Reason: ${request.reason}`;
    }

    await this.quoteRepository.save(quote);

    // Update ticket status to QUOTE_DECLINED
    ticket.status = TicketStatus.QUOTE_DECLINED;
    await this.ticketRepository.save(ticket);

    // Send notifications (placeholder - will be implemented in notification service integration)
    const notificationsSent = await this.sendDecisionNotifications(ticket, quote, QuoteStatus.DECLINED, user);

    return {
      success: true,
      ticketId: ticket.id,
      newStatus: TicketStatus.QUOTE_DECLINED,
      quoteStatus: QuoteStatus.DECLINED,
      updatedAt: quote.updatedAt,
      notificationsSent,
    };
  }

  private async sendDecisionNotifications(
    ticket: Ticket,
    quote: Quote,
    decision: QuoteStatus,
    tenant: User
  ): Promise<string[]> {
    // This will be integrated with the notification service
    // For now, return mock notification channels
    const notificationsSent: string[] = [];

    try {
      // TODO: Integrate with notification service
      // Send to supervisor
      if (ticket.supervisorId) {
        notificationsSent.push('email');
        notificationsSent.push('push_notification');
      }

      // Send to tenant (confirmation)
      notificationsSent.push('email');
      notificationsSent.push('push_notification');

      console.log(`Quote ${decision.toLowerCase()} notification sent for ticket ${ticket.id}`);
    } catch (error) {
      console.error('Failed to send quote decision notifications:', error);
    }

    return notificationsSent;
  }

  private mapToResponse(quote: Quote): QuoteResponse {
    return {
      id: quote.id,
      ticketId: quote.ticketId,
      laborCost: quote.laborCost,
      materialCost: quote.materialCost,
      totalCost: quote.totalCost,
      description: quote.description,
      status: quote.status,
      createdAt: quote.createdAt,
      approvedAt: quote.approvedAt,
      approvedBy: quote.approvedBy,
      expiresAt: quote.expiresAt,
      updatedAt: quote.updatedAt,
    };
  }
}