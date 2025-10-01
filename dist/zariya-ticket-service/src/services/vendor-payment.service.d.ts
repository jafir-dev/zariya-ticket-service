import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { Invoice, InvoiceStatus } from '../entities/invoice.entity';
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
export declare class VendorPaymentService {
    private readonly assignmentRepository;
    private readonly vendorRepository;
    private readonly invoiceRepository;
    private readonly logger;
    private readonly supportedCurrencies;
    private readonly processingFee;
    private readonly fixedFee;
    constructor(assignmentRepository: Repository<TicketAssignment>, vendorRepository: Repository<VendorProfile>, invoiceRepository: Repository<Invoice>);
    createPaymentIntent(request: PaymentRequest): Promise<PaymentResponse>;
    private validatePaymentRequest;
    private createInvoice;
    private generateInvoiceNumber;
    private createStripePaymentIntent;
    handleWebhookEvent(event: any): Promise<{
        success: boolean;
        message?: string;
    }>;
    private handlePaymentSuccess;
    private handlePaymentFailure;
    private handleInvoicePaymentSuccess;
    private handleInvoicePaymentFailure;
    private scheduleVendorPayout;
    getVendorInvoices(vendorId: string): Promise<InvoiceData[]>;
    getVendorEarnings(vendorId: string, period?: 'week' | 'month' | 'year'): Promise<{
        totalEarnings: number;
        completedAssignments: number;
        averagePerAssignment: number;
        pendingPayments: number;
        paidPayments: number;
    }>;
    getInvoicePaymentStatus(invoiceId: string): Promise<{
        status: string;
        paidAt?: Date;
        failureReason?: string;
        nextPaymentAttempt?: Date;
    }>;
    processRefund(invoiceId: string, amount?: number, reason?: string): Promise<PaymentResponse>;
    private processStripeRefund;
    processPendingPayouts(): Promise<void>;
    private processPayout;
    checkOverdueInvoices(): Promise<void>;
    private sendOverdueNotification;
}
