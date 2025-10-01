import { InvoiceService } from './invoice.service';
export declare class InvoiceRetryService {
    private readonly invoiceService;
    private readonly logger;
    private readonly maxRetries;
    private readonly retryDelay;
    constructor(invoiceService: InvoiceService);
    handleFailedInvoiceGenerations(): Promise<void>;
    retryInvoiceGeneration(ticketId: string, attempt?: number): Promise<void>;
    private findTicketsNeedingInvoiceRetry;
}
