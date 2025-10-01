import { Repository } from 'typeorm';
import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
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
export declare class NotificationService {
    private readonly userRepository;
    private readonly ticketRepository;
    private readonly logger;
    constructor(userRepository: Repository<User>, ticketRepository: Repository<Ticket>);
    sendMaterialsReadyNotification(materialRequest: MaterialRequest): Promise<void>;
    sendStatusUpdateNotification(materialRequest: MaterialRequest, oldStatus: MaterialRequestStatus, updatedBy: string): Promise<void>;
    sendRequestCreatedNotification(materialRequest: MaterialRequest): Promise<void>;
    sendInvoiceNotification(invoice: Invoice, tenant: User, pdfPath: string): Promise<void>;
    sendOverdueInvoiceNotification(invoice: Invoice, tenant: User): Promise<void>;
    sendPaymentReceiptNotification(receipt: Receipt, invoice: Invoice, tenant: User, pdfPath: string): Promise<void>;
    private sendInvoiceEmail;
    private sendOverdueInvoiceEmail;
    private sendReceiptEmail;
    sendVendorAssignmentNotification(assignment: any, vendor: User, ticket: Ticket, supervisor: User): Promise<void>;
    sendVendorStatusUpdateNotification(assignment: any, vendor: User, ticket: Ticket, oldStatus: string, newStatus: string): Promise<void>;
    sendVendorCompletionNotification(assignment: any, vendor: User, ticket: Ticket, completionNotes?: string): Promise<void>;
    sendVendorQuoteRequestNotification(ticket: Ticket, vendor: User, supervisor: User, specialization: string, serviceArea: string): Promise<void>;
    private sendVendorAssignmentEmail;
    private sendVendorCompletionEmail;
    private sendVendorQuoteRequestEmail;
    private sendNotification;
}
