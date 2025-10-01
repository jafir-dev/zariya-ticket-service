import { InvoiceStatus } from '../entities/invoice.entity';
export declare class CreateInvoiceDto {
    ticketId: string;
    quoteId: string;
    tenantId: string;
    supervisorId: string;
    amount: number;
    status: InvoiceStatus;
    dueDate?: Date;
    notes?: string;
}
