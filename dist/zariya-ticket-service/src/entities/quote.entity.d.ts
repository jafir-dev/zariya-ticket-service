import { Ticket } from './ticket.entity';
import { Invoice } from './invoice.entity';
export declare enum QuoteStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    DECLINED = "DECLINED",
    EXPIRED = "EXPIRED"
}
export declare class Quote {
    id: string;
    ticketId: string;
    ticket: Ticket;
    invoices: Invoice[];
    laborCost: number;
    materialCost: number;
    totalCost: number;
    description: string;
    status: QuoteStatus;
    createdAt: Date;
    approvedAt?: Date;
    approvedBy?: string;
    expiresAt?: Date;
    updatedAt: Date;
}
