import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { Invoice, InvoiceStatus } from '../entities/invoice.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

export interface PaymentRequest {
  assignmentId: string;
  amount: number;
  currency: string;
  description: string;
  metadata?: any;
}

export interface PaymentResponse {
  success: boolean;
  paymentId?: string;
  status?: string;
  clientSecret?: string;
  error?: string;
  message?: string;
}

export interface InvoiceData {
  id: string;
  invoiceNumber: string;
  ticketId: string;
  quoteId: string;
  vendorId?: string;
  tenantId: string;
  supervisorId: string;
  amount: number;
  status: InvoiceStatus;
  pdfUrl?: string;
  generatedAt: Date;
  sentAt?: Date;
  paidAt?: Date;
  dueDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentMethod {
  id: string;
  type: 'CARD' | 'BANK_TRANSFER' | 'DIGITAL_WALLET';
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  isDefault: boolean;
  createdAt: Date;
}

export interface VendorPayout {
  id: string;
  vendorId: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED';
  assignmentIds: string[];
  description: string;
  scheduledFor: Date;
  processedAt?: Date;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class VendorPaymentService {
  private readonly logger = new Logger(VendorPaymentService.name);
  private readonly supportedCurrencies = ['USD', 'EUR', 'GBP', 'CAD'];
  private readonly processingFee = 0.029; // 2.9% processing fee
  private readonly fixedFee = 0.30; // $0.30 fixed fee

  constructor(
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(VendorProfile)
    private readonly vendorRepository: Repository<VendorProfile>,
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
  ) {}

  async createPaymentIntent(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Validate request
      if (!this.validatePaymentRequest(request)) {
        return {
          success: false,
          error: 'INVALID_REQUEST',
          message: 'Invalid payment request data',
        };
      }

      // Get assignment details
      const assignment = await this.assignmentRepository.findOne({
        where: { id: request.assignmentId },
        relations: ['vendor', 'ticket'],
      });

      if (!assignment) {
        return {
          success: false,
          error: 'ASSIGNMENT_NOT_FOUND',
          message: 'Assignment not found',
        };
      }

      // Check if assignment is completed
      if (assignment.status !== AssignmentStatus.VENDOR_COMPLETED) {
        return {
          success: false,
          error: 'ASSIGNMENT_NOT_COMPLETED',
          message: 'Assignment must be completed before payment can be processed',
        };
      }

      // Check if payment already exists by looking for invoice related to this ticket
      const existingInvoice = await this.invoiceRepository.findOne({
        where: { ticketId: assignment.ticketId },
      });

      if (existingInvoice && existingInvoice.status === InvoiceStatus.PAID) {
        return {
          success: false,
          error: 'PAYMENT_ALREADY_PROCESSED',
          message: 'Payment has already been processed for this ticket',
        };
      }

      // Calculate total amount with fees
      const processingFee = (request.amount * this.processingFee) + this.fixedFee;
      const totalAmount = request.amount + processingFee;

      // Create invoice
      const invoice = await this.createInvoice(assignment, request, totalAmount);

      // Create payment intent with Stripe (mock implementation)
      const paymentResult = await this.createStripePaymentIntent({
        amount: Math.round(totalAmount * 100), // Convert to cents
        currency: request.currency.toLowerCase(),
        description: request.description,
        metadata: {
          invoiceId: invoice.id,
          assignmentId: request.assignmentId,
          vendorId: assignment.vendorId,
          tenantId: assignment.ticket.creatorId,
        },
      });

      if (paymentResult.success) {
        // Update invoice with payment ID
        await this.invoiceRepository.update(invoice.id, {
          status: InvoiceStatus.SENT,
          sentAt: new Date(),
        });

        this.logger.log(`Payment intent created for assignment ${request.assignmentId}`);
        return paymentResult;
      } else {
        // Clean up failed invoice
        await this.invoiceRepository.delete(invoice.id);
        return paymentResult;
      }
    } catch (error) {
      this.logger.error('Failed to create payment intent:', error);
      return {
        success: false,
        error: 'PAYMENT_PROCESSING_ERROR',
        message: 'Failed to process payment request',
      };
    }
  }

  private validatePaymentRequest(request: PaymentRequest): boolean {
    return (
      request.assignmentId &&
      request.amount > 0 &&
      this.supportedCurrencies.includes(request.currency.toUpperCase()) &&
      request.description &&
      request.description.length > 0
    );
  }

  private async createInvoice(
    assignment: TicketAssignment,
    request: PaymentRequest,
    totalAmount: number
  ): Promise<Invoice> {
    const invoiceNumber = await this.generateInvoiceNumber();

    const invoice = this.invoiceRepository.create({
      invoiceNumber,
      ticketId: assignment.ticketId,
      quoteId: 'VENDOR_DIRECT', // Special quote ID for vendor direct assignments
      tenantId: assignment.ticket.creatorId,
      supervisorId: assignment.supervisorId,
      amount: request.amount,
      status: InvoiceStatus.GENERATED,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      notes: request.description,
      generatedAt: new Date(),
    });

    return await this.invoiceRepository.save(invoice);
  }

  private async generateInvoiceNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of invoices for this month
    const count = await this.invoiceRepository.count({
      where: {
        createdAt: new Date(year, date.getMonth(), 1),
      },
    });

    return `INV-${year}${month}-${String(count + 1).padStart(4, '0')}`;
  }

  private async createStripePaymentIntent(paymentData: any): Promise<PaymentResponse> {
    // Mock Stripe integration - in production, this would call the actual Stripe API
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 100));

      const paymentIntentId = `pi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const clientSecret = `pi_${Date.now()}_secret_${Math.random().toString(36).substr(2, 9)}`;

      this.logger.debug(`Mock Stripe payment intent created: ${paymentIntentId}`);

      return {
        success: true,
        paymentId: paymentIntentId,
        status: 'requires_payment_method',
        clientSecret,
        message: 'Payment intent created successfully',
      };
    } catch (error) {
      this.logger.error('Stripe payment intent creation failed:', error);
      return {
        success: false,
        error: 'STRIPE_ERROR',
        message: 'Failed to create payment intent with Stripe',
      };
    }
  }

  async handleWebhookEvent(event: any): Promise<{ success: boolean; message?: string }> {
    try {
      const eventType = event.type;
      const data = event.data.object;

      switch (eventType) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSuccess(data);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailure(data);
          break;
        case 'invoice.payment_succeeded':
          await this.handleInvoicePaymentSuccess(data);
          break;
        case 'invoice.payment_failed':
          await this.handleInvoicePaymentFailure(data);
          break;
        default:
          this.logger.debug(`Unhandled webhook event type: ${eventType}`);
      }

      return { success: true, message: 'Webhook event processed successfully' };
    } catch (error) {
      this.logger.error('Failed to handle webhook event:', error);
      return { success: false, message: 'Failed to process webhook event' };
    }
  }

  private async handlePaymentSuccess(paymentIntent: any): Promise<void> {
    const invoiceId = paymentIntent.metadata?.invoiceId;
    if (!invoiceId) return;

    await this.invoiceRepository.update(invoiceId, {
      status: InvoiceStatus.PAID,
      paidAt: new Date(),
    });

    // Schedule vendor payout
    await this.scheduleVendorPayout(invoiceId);

    this.logger.log(`Payment succeeded for invoice ${invoiceId}`);
  }

  private async handlePaymentFailure(paymentIntent: any): Promise<void> {
    const invoiceId = paymentIntent.metadata?.invoiceId;
    if (!invoiceId) return;

    await this.invoiceRepository.update(invoiceId, {
      status: InvoiceStatus.GENERATED,
    });

    this.logger.warn(`Payment failed for invoice ${invoiceId}`);
  }

  private async handleInvoicePaymentSuccess(invoice: any): Promise<void> {
    // Handle recurring invoice payments if needed
    this.logger.log(`Invoice payment succeeded for invoice ${invoice.id}`);
  }

  private async handleInvoicePaymentFailure(invoice: any): Promise<void> {
    // Handle invoice payment failures
    this.logger.warn(`Invoice payment failed for invoice ${invoice.id}`);
  }

  private async scheduleVendorPayout(invoiceId: string): Promise<void> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
      relations: ['vendor'],
    });

    if (!invoice) return;

    // Calculate vendor payout amount (subtract processing fees)
    const processingFee = invoice.metadata?.processingFee || 0;
    const payoutAmount = invoice.amount; // Vendor gets the full amount, platform fee is separate

    // Create payout record
    const payout = {
      id: `payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      vendorId: invoice.vendorId,
      amount: payoutAmount,
      currency: invoice.currency,
      status: 'PENDING' as const,
      assignmentIds: [invoice.assignmentId],
      description: `Payout for invoice ${invoice.invoiceNumber}`,
      scheduledFor: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // TODO: Save payout to database when payout entity is created
    // await this.payoutRepository.save(payout);

    this.logger.log(`Payout scheduled for vendor ${invoice.vendorId}, amount: ${payoutAmount}`);
  }

  async getVendorInvoices(vendorId: string): Promise<InvoiceData[]> {
    // Note: In the current invoice structure, vendorId is not directly stored
    // We need to get invoices related to tickets that were assigned to this vendor
    const assignments = await this.assignmentRepository.find({
      where: { vendorId, assignmentType: 'VENDOR' },
    });

    const ticketIds = assignments.map(a => a.ticketId);

    const invoices = await this.invoiceRepository.find({
      where: { ticketId: ticketIds },
      order: { createdAt: 'DESC' },
    });

    return invoices.map(invoice => ({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      ticketId: invoice.ticketId,
      quoteId: invoice.quoteId,
      vendorId: vendorId,
      tenantId: invoice.tenantId,
      supervisorId: invoice.supervisorId,
      amount: invoice.amount,
      status: invoice.status,
      pdfUrl: invoice.pdfUrl,
      generatedAt: invoice.generatedAt,
      sentAt: invoice.sentAt,
      paidAt: invoice.paidAt,
      dueDate: invoice.dueDate,
      notes: invoice.notes,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    }));
  }

  async getVendorEarnings(vendorId: string, period: 'week' | 'month' | 'year' = 'month'): Promise<{
    totalEarnings: number;
    completedAssignments: number;
    averagePerAssignment: number;
    pendingPayments: number;
    paidPayments: number;
  }> {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    // Get vendor's invoices for the period
    const assignments = await this.assignmentRepository.find({
      where: { vendorId, assignmentType: 'VENDOR' },
    });

    const ticketIds = assignments.map(a => a.ticketId);

    const invoices = await this.invoiceRepository.find({
      where: {
        ticketId: ticketIds,
        createdAt: startDate,
      },
    });

    const totalEarnings = invoices
      .filter(inv => inv.status === InvoiceStatus.PAID)
      .reduce((sum, inv) => sum + inv.amount, 0);

    const completedAssignments = invoices.length;
    const averagePerAssignment = completedAssignments > 0 ? totalEarnings / completedAssignments : 0;
    const pendingPayments = invoices
      .filter(inv => inv.status === InvoiceStatus.SENT || inv.status === InvoiceStatus.GENERATED)
      .reduce((sum, inv) => sum + inv.amount, 0);
    const paidPayments = totalEarnings;

    return {
      totalEarnings,
      completedAssignments,
      averagePerAssignment,
      pendingPayments,
      paidPayments,
    };
  }

  async getInvoicePaymentStatus(invoiceId: string): Promise<{
    status: string;
    paidAt?: Date;
    failureReason?: string;
    nextPaymentAttempt?: Date;
  }> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
    });

    if (!invoice) {
      throw new Error('Invoice not found');
    }

    // Mock payment status check - in production, this would call the payment processor API
    if (invoice.status === InvoiceStatus.PAID) {
      return {
        status: 'PAID',
        paidAt: invoice.paidAt,
      };
    } else if (invoice.status === InvoiceStatus.SENT || invoice.status === InvoiceStatus.GENERATED) {
      return {
        status: 'PENDING',
        nextPaymentAttempt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Next day
      };
    } else {
      return {
        status: invoice.status,
      };
    }
  }

  async processRefund(invoiceId: string, amount?: number, reason?: string): Promise<PaymentResponse> {
    try {
      const invoice = await this.invoiceRepository.findOne({
        where: { id: invoiceId },
        relations: ['vendor', 'assignment'],
      });

      if (!invoice) {
        return {
          success: false,
          error: 'INVOICE_NOT_FOUND',
          message: 'Invoice not found',
        };
      }

      if (invoice.status !== InvoiceStatus.PAID) {
        return {
          success: false,
          error: 'INVOICE_NOT_PAID',
          message: 'Invoice must be paid before refund can be processed',
        };
      }

      const refundAmount = amount || invoice.amount;

      if (refundAmount > invoice.amount) {
        return {
          success: false,
          error: 'INVALID_AMOUNT',
          message: 'Refund amount cannot exceed invoice amount',
        };
      }

      // Process refund with Stripe (mock implementation)
      const refundResult = await this.processStripeRefund({
        paymentIntentId: invoice.paymentId,
        amount: Math.round(refundAmount * 100), // Convert to cents
        reason: reason || 'requested_by_customer',
      });

      if (refundResult.success) {
        // Update invoice status - note: existing invoice entity doesn't have refund status
        // For now, we'll mark it as CANCELLED and add refund info in notes
        await this.invoiceRepository.update(invoiceId, {
          status: InvoiceStatus.CANCELLED,
          notes: `${invoice.notes || ''}\n\nREFUND PROCESSED: Amount: $${refundAmount}, Reason: ${reason || 'Not specified'}, Refund ID: ${refundResult.refundId}, Date: ${new Date().toISOString()}`,
        });

        this.logger.log(`Refund processed for invoice ${invoiceId}, amount: ${refundAmount}`);
        return refundResult;
      } else {
        return refundResult;
      }
    } catch (error) {
      this.logger.error('Failed to process refund:', error);
      return {
        success: false,
        error: 'REFUND_PROCESSING_ERROR',
        message: 'Failed to process refund',
      };
    }
  }

  private async processStripeRefund(refundData: any): Promise<PaymentResponse> {
    // Mock Stripe refund processing
    try {
      await new Promise(resolve => setTimeout(resolve, 100));

      const refundId = `re_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return {
        success: true,
        paymentId: refundId,
        status: 'processed',
        message: 'Refund processed successfully',
      };
    } catch (error) {
      this.logger.error('Stripe refund processing failed:', error);
      return {
        success: false,
        error: 'STRIPE_REFUND_ERROR',
        message: 'Failed to process refund with Stripe',
      };
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async processPendingPayouts(): Promise<void> {
    try {
      // Process pending payouts that are scheduled for today
      // TODO: Implement actual payout processing when payout entity is created
      this.logger.log('Processing pending payouts...');

      // Mock processing
      const pendingPayouts = []; // Get from payout repository

      for (const payout of pendingPayouts) {
        await this.processPayout(payout);
      }

      this.logger.log(`Processed ${pendingPayouts.length} pending payouts`);
    } catch (error) {
      this.logger.error('Failed to process pending payouts:', error);
    }
  }

  private async processPayout(payout: any): Promise<void> {
    // Mock payout processing
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 100));

      // Update payout status
      // TODO: Update payout in repository
      this.logger.log(`Payout processed for vendor ${payout.vendorId}, amount: ${payout.amount}`);
    } catch (error) {
      this.logger.error(`Failed to process payout ${payout.id}:`, error);

      // Update payout status to failed
      // TODO: Update payout in repository with failure reason
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async checkOverdueInvoices(): Promise<void> {
    try {
      const overdueDate = new Date();
      overdueDate.setDate(overdueDate.getDate() - 30);

      const overdueInvoices = await this.invoiceRepository.find({
        where: {
          status: InvoiceStatus.SENT,
          dueDate: overdueDate,
        },
      });

      for (const invoice of overdueInvoices) {
        await this.invoiceRepository.update(invoice.id, {
          status: InvoiceStatus.OVERDUE,
        });

        // Send overdue notification
        await this.sendOverdueNotification(invoice);
        this.logger.warn(`Invoice ${invoice.invoiceNumber} marked as overdue`);
      }
    } catch (error) {
      this.logger.error('Failed to check overdue invoices:', error);
    }
  }

  private async sendOverdueNotification(invoice: Invoice): Promise<void> {
    // TODO: Implement notification service integration
    this.logger.log(`Sending overdue notification for invoice ${invoice.invoiceNumber}`);
  }
}