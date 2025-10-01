import { Ticket } from './ticket.entity';
import { Quote } from './quote.entity';
import { User } from '../../zariya-user-service/src/entities/user.entity';
import { Receipt } from './receipt.entity';
export declare enum InvoiceStatus {
    GENERATED = "GENERATED",
    SENT = "SENT",
    PAID = "PAID",
    OVERDUE = "OVERDUE",
    CANCELLED = "CANCELLED"
}
export declare class Invoice {
    id: string;
    invoiceNumber: string;
    ticketId: string;
    quoteId: string;
    tenantId: string;
    supervisorId: string;
    amount: number;
    status: InvoiceStatus;
    pdfUrl: string;
    generatedAt: Date;
    sentAt: Date;
    paidAt: Date;
    dueDate: Date;
    notes: string;
    createdAt: Date;
    updatedAt: Date;
    ticket: Ticket;
    quote: Quote;
    tenant: User;
    supervisor: User;
    receipts: Receipt[];
}
