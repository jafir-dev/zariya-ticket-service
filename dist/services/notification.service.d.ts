import { Repository } from 'typeorm';
import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { MailerService } from '@nestjs-modules/mailer';
export interface NotificationPayload {
    type: 'MATERIALS_READY' | 'STATUS_UPDATE' | 'REQUEST_CREATED' | 'INVOICE_GENERATED' | 'INVOICE_OVERDUE' | 'PAYMENT_RECEIVED';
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
        invoiceNumber?: string;
        invoiceAmount?: number;
        dueDate?: Date;
        paymentMethod?: string;
        receiptNumber?: string;
        pdfPath?: string;
    };
}
export declare class NotificationService {
    private readonly userRepository;
    private readonly ticketRepository;
    private readonly mailerService;
    private readonly logger;
    constructor(userRepository: Repository<User>, ticketRepository: Repository<Ticket>, mailerService: MailerService);
    sendMaterialsReadyNotification(materialRequest: MaterialRequest): Promise<void>;
    sendStatusUpdateNotification(materialRequest: MaterialRequest, oldStatus: MaterialRequestStatus, updatedBy: string): Promise<void>;
    sendRequestCreatedNotification(materialRequest: MaterialRequest): Promise<void>;
    sendInvoiceNotification(invoice: Invoice, tenant: User, pdfPath: string): Promise<void>;
    sendOverdueInvoiceNotification(invoice: Invoice, tenant: User): Promise<void>;
    sendPaymentReceiptNotification(receipt: Receipt, invoice: Invoice, tenant: User, pdfPath: string): Promise<void>;
    private sendInvoiceEmail;
    private sendOverdueInvoiceEmail;
    private sendReceiptEmail;
    private sendNotification;
}
