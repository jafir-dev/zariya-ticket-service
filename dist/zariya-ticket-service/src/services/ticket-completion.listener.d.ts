import { InvoiceService } from './invoice.service';
export declare class TicketCompletionListener {
    private readonly invoiceService;
    private readonly logger;
    constructor(invoiceService: InvoiceService);
    handleTicketCompletion(payload: TicketCompletedEvent): Promise<void>;
}
export interface TicketCompletedEvent {
    ticketId: string;
    completedBy: string;
    completedAt: Date;
    hasApprovedQuote: boolean;
}
