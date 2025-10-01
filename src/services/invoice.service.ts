import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { Ticket } from '../entities/ticket.entity';
import { Quote } from '../entities/quote.entity';
import { PdfGenerationService } from './pdf-generation.service';
import { NotificationService } from '../services/notification.service';
import { EnhancedNotificationService } from './enhanced-notification.service';
// import { UserService } from '../../../../zariya-user-service/src/services/user.service'; // TODO: Cross-service integration
import { InvoiceMonitoringService } from './invoice-monitoring.service';
import { InvoiceStatus } from '../entities/invoice.entity';

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(Receipt)
    private readonly receiptRepository: Repository<Receipt>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(Quote)
    private readonly quoteRepository: Repository<Quote>,
    private readonly pdfGenerationService: PdfGenerationService,
    private readonly notificationService: NotificationService,
    private readonly enhancedNotificationService: EnhancedNotificationService,
    // private readonly userService: UserService, // TODO: Re-enable when user service integration is available
    private readonly monitoringService: InvoiceMonitoringService,
  ) {}

  async generateInvoiceForCompletedTicket(ticketId: string): Promise<Invoice> {
    const startTime = Date.now();

    try {
      const ticket = await this.ticketRepository.findOne({
        where: { id: ticketId },
        relations: ['quote', 'creator', 'supervisor']
      });

      if (!ticket) {
        throw new NotFoundException(`Ticket with ID ${ticketId} not found`);
      }

      if (ticket.status !== 'COMPLETED') {
        throw new BadRequestException(`Ticket must be completed to generate invoice. Current status: ${ticket.status}`);
      }

      if (!ticket.quotes || ticket.quotes.length === 0 || ticket.quotes[0].status !== 'APPROVED') {
        throw new BadRequestException('Ticket must have an approved quote to generate invoice');
      }

      // Check if invoice already exists
      const existingInvoice = await this.invoiceRepository.findOne({
        where: { ticketId: ticket.id }
      });

      if (existingInvoice) {
        this.logger.warn(`Invoice already exists for ticket ${ticketId}`);
        return existingInvoice;
      }

      // Generate invoice number
      const invoiceNumber = await this.generateInvoiceNumber();

      // Create invoice
      const invoice = this.invoiceRepository.create({
        invoiceNumber,
        ticketId: ticket.id,
        quoteId: ticket.quotes[0].id,
        tenantId: ticket.creatorId,
        supervisorId: ticket.supervisorId,
        amount: ticket.quotes[0].totalCost,
        status: InvoiceStatus.GENERATED,
        dueDate: this.calculateDueDate(),
        generatedAt: new Date(),
      });

      const savedInvoice = await this.invoiceRepository.save(invoice);

      // Get user names for PDF generation
      // TODO: Re-enable when user service integration is available
      // const tenantProfile = await this.userService.getUserProfile(ticket.creatorId);
      // const supervisorProfile = await this.userService.getUserProfile(ticket.supervisorId);
      const tenantProfile = { fullName: 'Tenant Name' }; // Mock data for now
      const supervisorProfile = { fullName: 'Supervisor Name' }; // Mock data for now

      // Generate PDF
      const pdfUrl = await this.pdfGenerationService.generateInvoicePdf(
        savedInvoice,
        ticket,
        ticket.quotes[0],
        tenantProfile.fullName,
        supervisorProfile.fullName
      );

      // Update invoice with PDF URL
      savedInvoice.pdfUrl = pdfUrl;
      await this.invoiceRepository.save(savedInvoice);

      // Send email notification to tenant using enhanced notification service
      await this.enhancedNotificationService.sendInvoiceNotificationWithPreferences(savedInvoice, pdfUrl);

      this.logger.log(`Generated invoice ${invoiceNumber} for ticket ${ticketId}`);
      return savedInvoice;
    } catch (error) {
      this.logger.error(`Error generating invoice for ticket ${ticketId}:`, error);
      throw error;
    }
  }

  async getInvoiceById(id: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id },
      relations: ['ticket', 'quote', 'tenant', 'supervisor', 'receipts']
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return invoice;
  }

  async getInvoicesByUser(userId: string, role: string): Promise<Invoice[]> {
    let whereCondition = {};

    if (role === 'TENANT') {
      whereCondition = { tenantId: userId };
    } else if (role === 'SUPERVISOR') {
      whereCondition = { supervisorId: userId };
    } else {
      throw new BadRequestException('Invalid role for invoice retrieval');
    }

    return this.invoiceRepository.find({
      where: whereCondition,
      relations: ['ticket', 'quote'],
      order: { createdAt: 'DESC' }
    });
  }

  async updateInvoiceStatus(id: string, status: InvoiceStatus, notes?: string): Promise<Invoice> {
    const invoice = await this.getInvoiceById(id);

    invoice.status = status;
    if (notes) {
      invoice.notes = notes;
    }

    // Update timestamp based on status
    if (status === InvoiceStatus.SENT) {
      invoice.sentAt = new Date();
    } else if (status === InvoiceStatus.PAID) {
      invoice.paidAt = new Date();
    }

    const updatedInvoice = await this.invoiceRepository.save(invoice);

    // Send notification for status changes
    if (status === InvoiceStatus.PAID) {
      await this.notifySupervisorInvoicePaid(updatedInvoice);
    }

    return updatedInvoice;
  }

  async createReceipt(invoiceId: string, paymentMethod: string, transactionId?: string, notes?: string): Promise<Receipt> {
    const invoice = await this.getInvoiceById(invoiceId);

    if (invoice.status !== InvoiceStatus.SENT && invoice.status !== InvoiceStatus.OVERDUE) {
      throw new BadRequestException('Invoice must be sent or overdue to create receipt');
    }

    // Generate receipt number
    const receiptNumber = await this.generateReceiptNumber();

    // Create receipt
    const receipt = this.receiptRepository.create({
      receiptNumber,
      invoiceId: invoice.id,
      amount: invoice.amount,
      paymentMethod,
      transactionId,
      notes,
    });

    const savedReceipt = await this.receiptRepository.save(receipt);

    // Generate receipt PDF
    const pdfUrl = await this.pdfGenerationService.generateReceiptPdf(savedReceipt, invoice);
    savedReceipt.pdfUrl = pdfUrl;
    await this.receiptRepository.save(savedReceipt);

    // Update invoice status to PAID
    await this.updateInvoiceStatus(invoice.id, InvoiceStatus.PAID, notes);

    // Send payment receipt notification to tenant
    await this.enhancedNotificationService.sendPaymentReceiptNotificationWithPreferences(savedReceipt, invoice, pdfUrl);

    this.logger.log(`Created receipt ${receiptNumber} for invoice ${invoice.invoiceNumber}`);
    return savedReceipt;
  }

  async getReceiptById(id: string): Promise<Receipt> {
    const receipt = await this.receiptRepository.findOne({
      where: { id },
      relations: ['invoice']
    });

    if (!receipt) {
      throw new NotFoundException(`Receipt with ID ${id} not found`);
    }

    return receipt;
  }

  async getInvoicePdfUrl(id: string): Promise<string> {
    const invoice = await this.getInvoiceById(id);

    if (!invoice.pdfUrl) {
      throw new NotFoundException(`PDF not available for invoice ${id}`);
    }

    return invoice.pdfUrl;
  }

  async getReceiptPdfUrl(id: string): Promise<string> {
    const receipt = await this.getReceiptById(id);

    if (!receipt.pdfUrl) {
      throw new NotFoundException(`PDF not available for receipt ${id}`);
    }

    return receipt.pdfUrl;
  }

  private async generateInvoiceNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of invoices for this month
    const count = await this.invoiceRepository.count({
      where: {
        createdAt: Between(
          new Date(year, date.getMonth(), 1),
          new Date(year, date.getMonth() + 1, 1)
        )
      }
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `INV-${year}${month}-${sequence}`;
  }

  private async generateReceiptNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of receipts for this month
    const count = await this.receiptRepository.count({
      where: {
        createdAt: Between(
          new Date(year, date.getMonth(), 1),
          new Date(year, date.getMonth() + 1, 1)
        )
      }
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `REC-${year}${month}-${sequence}`;
  }

  private calculateDueDate(): Date {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30); // 30 days from now
    return dueDate;
  }

  private async sendInvoiceEmail(invoice: Invoice, ticket: Ticket, tenantEmail: string): Promise<void> {
    try {
      const subject = `Invoice ${invoice.invoiceNumber} for Service Request`;
      const text = `Dear Tenant,\n\nYour invoice ${invoice.invoiceNumber} for service request "${ticket.title}" is now available.\n\nAmount: $${invoice.amount.toFixed(2)}\nDue Date: ${invoice.dueDate.toLocaleDateString()}\n\nYou can download the invoice from your portal.\n\nThank you,\nFacility Management Company`;

      // TODO: Re-enable email when mailer service is available
      // await this.notificationService.sendEmail(tenantEmail, subject, text, {
      //   invoiceId: invoice.id,
      //   ticketId: ticket.id
      // });

      // Update invoice status to SENT
      await this.updateInvoiceStatus(invoice.id, InvoiceStatus.SENT);
    } catch (error) {
      this.logger.error(`Error sending invoice email for ${invoice.invoiceNumber}:`, error);
      // Don't throw here - we don't want to fail the invoice generation because of email issues
    }
  }

  private async notifySupervisorInvoicePaid(invoice: Invoice): Promise<void> {
    try {
      // TODO: Re-enable when user service integration is available
      // const supervisor = await this.userService.getUserProfile(invoice.supervisorId);
      const supervisor = { email: 'supervisor@example.com' }; // Mock data for now
      const subject = `Invoice ${invoice.invoiceNumber} Paid`;
      const text = `Invoice ${invoice.invoiceNumber} has been paid in full. Amount: $${invoice.amount.toFixed(2)}`;

      // TODO: Re-enable email when mailer service is available
      // await this.notificationService.sendEmail(supervisor.email, subject, text, {
      //   invoiceId: invoice.id,
      //   status: 'PAID'
      // });
    } catch (error) {
      this.logger.error(`Error notifying supervisor about paid invoice ${invoice.invoiceNumber}:`, error);
    }
  }
}