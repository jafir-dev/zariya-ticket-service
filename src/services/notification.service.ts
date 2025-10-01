import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { Invoice } from '../entities/invoice.entity';
import { InvoiceStatus } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
// import { MailerService } from '@nestjs-modules/mailer'; // TODO: Install @nestjs-modules/mailer

export interface NotificationPayload {
  type: 'MATERIALS_READY' | 'STATUS_UPDATE' | 'REQUEST_CREATED' | 'INVOICE_GENERATED' | 'INVOICE_OVERDUE' | 'PAYMENT_RECEIVED' | 'VENDOR_ASSIGNMENT' | 'VENDOR_STATUS_UPDATE' | 'VENDOR_COMPLETION' | 'VENDOR_QUOTE_REQUEST';
  materialRequestId?: string;
  ticketId?: string;
  invoiceId?: string;
  receiptId?: string;
  message: string;
  recipients: User[];
  data: {
    materialName?: string;
    quantity?: number;
    status?: MaterialRequestStatus;
    technicianId?: string;
    supervisorId?: string;
    vendorId?: string;
    invoiceNumber?: string;
    invoiceAmount?: number;
    dueDate?: Date;
    paymentMethod?: string;
    receiptNumber?: string;
    pdfPath?: string;
    vendorName?: string;
    assignmentId?: string;
    expectedCompletionDate?: Date;
    quotedPrice?: number;
    completionNotes?: string;
    specialization?: string;
    serviceArea?: string;
  };
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    // private readonly mailerService: MailerService, // TODO: Install @nestjs-modules/mailer
  ) {}

  async sendMaterialsReadyNotification(materialRequest: MaterialRequest): Promise<void> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: materialRequest.ticketId },
      relations: ['assignee', 'supervisor'],
    });

    if (!ticket) {
      return;
    }

    const recipients: User[] = [];

    // Notify technician if assigned
    if (ticket.assignee) {
      recipients.push(ticket.assignee);
    }

    // Notify supervisor
    if (ticket.supervisor) {
      recipients.push(ticket.supervisor);
    }

    const notification: NotificationPayload = {
      type: 'MATERIALS_READY',
      materialRequestId: materialRequest.id,
      ticketId: materialRequest.ticketId,
      message: `Materials ready for ticket #${ticket.id}: ${materialRequest.title}`,
      recipients,
      data: {
        materialName: materialRequest.title,
        quantity: materialRequest.quantity,
        status: materialRequest.status,
        technicianId: ticket.assignee?.id,
        supervisorId: ticket.supervisor?.id,
      },
    };

    await this.sendNotification(notification);
  }

  async sendStatusUpdateNotification(
    materialRequest: MaterialRequest,
    oldStatus: MaterialRequestStatus,
    updatedBy: string,
  ): Promise<void> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: materialRequest.ticketId },
      relations: ['assignee', 'supervisor', 'creator'],
    });

    if (!ticket) {
      return;
    }

    const recipients: User[] = [];

    // Always notify the requester
    const requester = await this.userRepository.findOne({
      where: { id: materialRequest.requestedBy },
    });

    if (requester) {
      recipients.push(requester);
    }

    // Notify technician if assigned
    if (ticket.assignee && ticket.assignee.id !== materialRequest.requestedBy) {
      recipients.push(ticket.assignee);
    }

    // Notify supervisor if different from requester
    if (ticket.supervisor && ticket.supervisor.id !== materialRequest.requestedBy) {
      recipients.push(ticket.supervisor);
    }

    const notification: NotificationPayload = {
      type: 'STATUS_UPDATE',
      materialRequestId: materialRequest.id,
      ticketId: materialRequest.ticketId,
      message: `Material request status updated from ${oldStatus} to ${materialRequest.status} for ${materialRequest.title}`,
      recipients,
      data: {
        materialName: materialRequest.title,
        quantity: materialRequest.quantity,
        status: materialRequest.status,
        technicianId: ticket.assignee?.id,
        supervisorId: ticket.supervisor?.id,
      },
    };

    await this.sendNotification(notification);
  }

  async sendRequestCreatedNotification(materialRequest: MaterialRequest): Promise<void> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: materialRequest.ticketId },
      relations: ['assignee', 'supervisor'],
    });

    if (!ticket) {
      return;
    }

    const recipients: User[] = [];

    // Notify procurement users
    const procurementUsers = await this.userRepository.find({
      where: { role: 'PROCUREMENT' as any },
    });

    recipients.push(...procurementUsers);

    // Notify supervisor
    if (ticket.supervisor) {
      recipients.push(ticket.supervisor);
    }

    const notification: NotificationPayload = {
      type: 'REQUEST_CREATED',
      materialRequestId: materialRequest.id,
      ticketId: materialRequest.ticketId,
      message: `New material request created for ticket #${ticket.id}: ${materialRequest.title}`,
      recipients,
      data: {
        materialName: materialRequest.title,
        quantity: materialRequest.quantity,
        status: materialRequest.status,
        technicianId: ticket.assignee?.id,
        supervisorId: ticket.supervisor?.id,
      },
    };

    await this.sendNotification(notification);
  }

  async sendInvoiceNotification(
    invoice: Invoice,
    tenant: User,
    pdfPath: string,
  ): Promise<void> {
    try {
      const notification: NotificationPayload = {
        type: 'INVOICE_GENERATED',
        invoiceId: invoice.id,
        ticketId: invoice.ticketId,
        message: `New invoice ${invoice.invoiceNumber} generated for ticket #${invoice.ticketId}`,
        recipients: [tenant],
        data: {
          invoiceNumber: invoice.invoiceNumber,
          invoiceAmount: parseFloat(invoice.amount.toString()),
          dueDate: invoice.dueDate,
          pdfPath,
        },
      };

      await this.sendInvoiceEmail(tenant, invoice, pdfPath);
      await this.sendNotification(notification);

      this.logger.log(`Invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send invoice notification for invoice ${invoice.invoiceNumber}:`, error);
      throw error;
    }
  }

  async sendOverdueInvoiceNotification(
    invoice: Invoice,
    tenant: User,
  ): Promise<void> {
    try {
      const notification: NotificationPayload = {
        type: 'INVOICE_OVERDUE',
        invoiceId: invoice.id,
        ticketId: invoice.ticketId,
        message: `Invoice ${invoice.invoiceNumber} is overdue`,
        recipients: [tenant],
        data: {
          invoiceNumber: invoice.invoiceNumber,
          invoiceAmount: parseFloat(invoice.amount.toString()),
          dueDate: invoice.dueDate,
        },
      };

      await this.sendOverdueInvoiceEmail(tenant, invoice);
      await this.sendNotification(notification);

      this.logger.log(`Overdue invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send overdue invoice notification for invoice ${invoice.invoiceNumber}:`, error);
      throw error;
    }
  }

  async sendPaymentReceiptNotification(
    receipt: Receipt,
    invoice: Invoice,
    tenant: User,
    pdfPath: string,
  ): Promise<void> {
    try {
      const notification: NotificationPayload = {
        type: 'PAYMENT_RECEIVED',
        receiptId: receipt.id,
        invoiceId: invoice.id,
        ticketId: invoice.ticketId,
        message: `Payment received for invoice ${invoice.invoiceNumber}`,
        recipients: [tenant],
        data: {
          invoiceNumber: invoice.invoiceNumber,
          receiptNumber: receipt.receiptNumber,
          invoiceAmount: parseFloat(invoice.amount.toString()),
          paymentMethod: receipt.paymentMethod,
          pdfPath,
        },
      };

      await this.sendReceiptEmail(tenant, invoice, receipt, pdfPath);
      await this.sendNotification(notification);

      this.logger.log(`Payment receipt notification sent to tenant ${tenant.email} for receipt ${receipt.receiptNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send payment receipt notification for receipt ${receipt.receiptNumber}:`, error);
      throw error;
    }
  }

  // TODO: Re-enable email when mailer service is available
  private async sendInvoiceEmail(tenant: User, invoice: Invoice, pdfPath: string): Promise<void> {
    // Email functionality disabled until mailer service is installed
    this.logger.log(`Email would be sent to ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    return;
    try {
      // TODO: Re-enable email when mailer service is available
      // await this.mailerService.sendMail({
      //   to: tenant.email,
      //   subject: `Invoice ${invoice.invoiceNumber} from FMC Facility Management`,
      //   template: 'invoice',
      //   context: {
      //     tenantName: `${tenant.firstName} ${tenant.lastName}`,
      //     invoiceNumber: invoice.invoiceNumber,
      //     invoiceAmount: invoice.amount,
      //     dueDate: invoice.dueDate,
      //     ticketId: invoice.ticketId,
      //     propertyName: 'Your Property', // This would come from the ticket
      //     currentYear: new Date().getFullYear(),
      //   },
      //   attachments: [
      //     {
      //       filename: `${invoice.invoiceNumber}.pdf`,
      //       path: pdfPath,
      //     },
      //   ],
      // });
    } catch (error) {
      this.logger.error(`Failed to send invoice email to ${tenant.email}:`, error);
      throw error;
    }
  }

  private async sendOverdueInvoiceEmail(tenant: User, invoice: Invoice): Promise<void> {
    // TODO: Re-enable email when mailer service is available
    this.logger.log(`Overdue invoice email would be sent to ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    return;
    // try {
    //   await this.mailerService.sendMail({
    //     to: tenant.email,
    //     subject: `URGENT: Overdue Invoice ${invoice.invoiceNumber} from FMC Facility Management`,
    //     template: 'invoice-overdue',
    //     context: {
    //       tenantName: `${tenant.firstName} ${tenant.lastName}`,
    //       invoiceNumber: invoice.invoiceNumber,
    //       invoiceAmount: invoice.amount,
    //       dueDate: invoice.dueDate,
    //       daysOverdue: Math.floor((Date.now() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
    //       ticketId: invoice.ticketId,
    //       currentYear: new Date().getFullYear(),
    //     },
    //   });
    // } catch (error) {
    //   this.logger.error(`Failed to send overdue invoice email to ${tenant.email}:`, error);
    //   throw error;
    // }
  }

  private async sendReceiptEmail(
    tenant: User,
    invoice: Invoice,
    receipt: Receipt,
    pdfPath: string,
  ): Promise<void> {
    // TODO: Re-enable email when mailer service is available
    this.logger.log(`Receipt email would be sent to ${tenant.email} for receipt ${receipt.receiptNumber}`);
    return;
    // try {
    //   await this.mailerService.sendMail({
    //     to: tenant.email,
    //     subject: `Payment Receipt ${receipt.receiptNumber} for Invoice ${invoice.invoiceNumber}`,
    //     template: 'payment-receipt',
    //     context: {
    //       tenantName: `${tenant.firstName} ${tenant.lastName}`,
    //       receiptNumber: receipt.receiptNumber,
    //       invoiceNumber: invoice.invoiceNumber,
    //       paymentAmount: receipt.amount,
    //       paymentMethod: receipt.paymentMethod,
    //       transactionId: receipt.transactionId,
    //       paymentDate: receipt.createdAt,
    //       ticketId: invoice.ticketId,
    //       currentYear: new Date().getFullYear(),
    //     },
    //     attachments: [
    //       {
    //         filename: `${receipt.receiptNumber}.pdf`,
    //         path: pdfPath,
    //       },
    //     ],
    //   });
    // } catch (error) {
    //   this.logger.error(`Failed to send receipt email to ${tenant.email}:`, error);
    //   throw error;
    // }
  }

  // Vendor Notification Methods
  async sendVendorAssignmentNotification(
    assignment: any,
    vendor: User,
    ticket: Ticket,
    supervisor: User
  ): Promise<void> {
    try {
      const notification: NotificationPayload = {
        type: 'VENDOR_ASSIGNMENT',
        ticketId: ticket.id,
        message: `New ticket assignment from ${supervisor.firstName} ${supervisor.lastName}: ${ticket.title}`,
        recipients: [vendor],
        data: {
          vendorName: `${vendor.firstName} ${vendor.lastName}`,
          vendorId: vendor.id,
          supervisorId: supervisor.id,
          assignmentId: assignment.id,
          expectedCompletionDate: assignment.expectedCompletionDate,
          quotedPrice: assignment.quotedPrice,
        },
      };

      await this.sendVendorAssignmentEmail(vendor, assignment, ticket, supervisor);
      await this.sendNotification(notification);

      this.logger.log(`Vendor assignment notification sent to ${vendor.email} for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor assignment notification for ticket ${ticket.id}:`, error);
      throw error;
    }
  }

  async sendVendorStatusUpdateNotification(
    assignment: any,
    vendor: User,
    ticket: Ticket,
    oldStatus: string,
    newStatus: string
  ): Promise<void> {
    try {
      const recipients: User[] = [];

      // Always notify the supervisor
      if (ticket.supervisor) {
        recipients.push(ticket.supervisor);
      }

      // Notify tenant if different from supervisor
      if (ticket.creator && ticket.creator.id !== ticket.supervisor?.id) {
        recipients.push(ticket.creator);
      }

      const notification: NotificationPayload = {
        type: 'VENDOR_STATUS_UPDATE',
        ticketId: ticket.id,
        message: `Vendor ${vendor.firstName} ${vendor.lastName} updated ticket status from ${oldStatus} to ${newStatus}`,
        recipients,
        data: {
          vendorName: `${vendor.firstName} ${vendor.lastName}`,
          vendorId: vendor.id,
          supervisorId: ticket.supervisor?.id,
          assignmentId: assignment.id,
        },
      };

      await this.sendNotification(notification);

      this.logger.log(`Vendor status update notification sent for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor status update notification for ticket ${ticket.id}:`, error);
      throw error;
    }
  }

  async sendVendorCompletionNotification(
    assignment: any,
    vendor: User,
    ticket: Ticket,
    completionNotes?: string
  ): Promise<void> {
    try {
      const recipients: User[] = [];

      // Notify supervisor
      if (ticket.supervisor) {
        recipients.push(ticket.supervisor);
      }

      // Notify creator (tenant)
      if (ticket.creator) {
        recipients.push(ticket.creator);
      }

      const notification: NotificationPayload = {
        type: 'VENDOR_COMPLETION',
        ticketId: ticket.id,
        message: `Vendor ${vendor.firstName} ${vendor.lastName} completed ticket ${ticket.title}`,
        recipients,
        data: {
          vendorName: `${vendor.firstName} ${vendor.lastName}`,
          vendorId: vendor.id,
          supervisorId: ticket.supervisor?.id,
          assignmentId: assignment.id,
          completionNotes,
        },
      };

      await this.sendVendorCompletionEmail(vendor, assignment, ticket, completionNotes);
      await this.sendNotification(notification);

      this.logger.log(`Vendor completion notification sent for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor completion notification for ticket ${ticket.id}:`, error);
      throw error;
    }
  }

  async sendVendorQuoteRequestNotification(
    ticket: Ticket,
    vendor: User,
    supervisor: User,
    specialization: string,
    serviceArea: string
  ): Promise<void> {
    try {
      const notification: NotificationPayload = {
        type: 'VENDOR_QUOTE_REQUEST',
        ticketId: ticket.id,
        message: `Quote request from ${supervisor.firstName} ${supervisor.lastName} for ${specialization} services in ${serviceArea}`,
        recipients: [vendor],
        data: {
          vendorName: `${vendor.firstName} ${vendor.lastName}`,
          vendorId: vendor.id,
          supervisorId: supervisor.id,
          specialization,
          serviceArea,
        },
      };

      await this.sendVendorQuoteRequestEmail(vendor, ticket, supervisor, specialization, serviceArea);
      await this.sendNotification(notification);

      this.logger.log(`Vendor quote request notification sent to ${vendor.email} for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor quote request notification for ticket ${ticket.id}:`, error);
      throw error;
    }
  }

  private async sendVendorAssignmentEmail(
    vendor: User,
    assignment: any,
    ticket: Ticket,
    supervisor: User
  ): Promise<void> {
    // TODO: Re-enable email when mailer service is available
    this.logger.log(`Vendor assignment email would be sent to ${vendor.email} for ticket ${ticket.title}`);
    return;
    // try {
    //   await this.mailerService.sendMail({
    //     to: vendor.email,
    //     subject: `New Ticket Assignment from FMC Facility Management`,
    //     template: 'vendor-assignment',
    //     context: {
    //       vendorName: `${vendor.firstName} ${vendor.lastName}`,
    //       supervisorName: `${supervisor.firstName} ${supervisor.lastName}`,
    //       ticketTitle: ticket.title,
    //       ticketId: ticket.id,
    //       expectedCompletionDate: assignment.expectedCompletionDate,
    //       quotedPrice: assignment.quotedPrice,
    //       assignmentNotes: assignment.notes,
    //       currentYear: new Date().getFullYear(),
    //     },
    //   });
    // } catch (error) {
    //   this.logger.error(`Failed to send vendor assignment email to ${vendor.email}:`, error);
    //   throw error;
    // }
  }

  private async sendVendorCompletionEmail(
    vendor: User,
    assignment: any,
    ticket: Ticket,
    completionNotes?: string
  ): Promise<void> {
    // TODO: Re-enable email when mailer service is available
    this.logger.log(`Vendor completion email would be sent for ticket ${ticket.title}`);
    return;
    // try {
    //   const recipients = [ticket.supervisor?.email, ticket.creator?.email].filter(Boolean);

    //   await this.mailerService.sendMail({
    //     to: recipients,
    //     subject: `Vendor Completed Ticket ${ticket.title}`,
    //     template: 'vendor-completion',
    //     context: {
    //       vendorName: `${vendor.firstName} ${vendor.lastName}`,
    //       ticketTitle: ticket.title,
    //       ticketId: ticket.id,
    //       completionNotes,
    //       completionDate: new Date(),
    //       currentYear: new Date().getFullYear(),
    //     },
    //   });
    // } catch (error) {
    //   this.logger.error(`Failed to send vendor completion email:`, error);
    //   throw error;
    // }
  }

  private async sendVendorQuoteRequestEmail(
    vendor: User,
    ticket: Ticket,
    supervisor: User,
    specialization: string,
    serviceArea: string
  ): Promise<void> {
    // TODO: Re-enable email when mailer service is available
    this.logger.log(`Quote request email would be sent to ${vendor.email} for ${specialization} services`);
    return;
    // try {
    //   await this.mailerService.sendMail({
    //     to: vendor.email,
    //     subject: `Quote Request for ${specialization} Services - FMC Facility Management`,
    //     template: 'vendor-quote-request',
    //     context: {
    //       vendorName: `${vendor.firstName} ${vendor.lastName}`,
    //       supervisorName: `${supervisor.firstName} ${supervisor.lastName}`,
    //       ticketTitle: ticket.title,
    //       ticketId: ticket.id,
    //       specialization,
    //       serviceArea,
    //       requestDate: new Date(),
    //       currentYear: new Date().getFullYear(),
    //     },
    //   });
    // } catch (error) {
    //   this.logger.error(`Failed to send vendor quote request email to ${vendor.email}:`, error);
    //   throw error;
    // }
  }

  private async sendNotification(notification: NotificationPayload): Promise<void> {
    // In a real implementation, this would integrate with:
    // - WebSocket for real-time notifications
    // - Email service for email notifications
    // - Push notification service for mobile apps
    // - Database logging for notification history

    // For now, we'll log the notification
    console.log('Notification sent:', {
      type: notification.type,
      message: notification.message,
      recipients: notification.recipients.map(r => ({ id: r.id, email: r.email, role: r.role })),
      data: notification.data,
      timestamp: new Date().toISOString(),
    });

    // Here you would integrate with your actual notification system
    // Example: await this.webSocketGateway.sendNotification(notification);
    // Example: await this.emailService.sendNotificationEmail(notification);
  }
}