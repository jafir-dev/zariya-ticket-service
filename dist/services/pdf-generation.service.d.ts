import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { Ticket } from '../entities/ticket.entity';
import { Quote } from '../entities/quote.entity';
export declare class PdfGenerationService {
    private readonly logger;
    private readonly uploadsDir;
    constructor();
    generateInvoicePdf(invoice: Invoice, ticket: Ticket, quote: Quote, tenantName: string, supervisorName: string): Promise<string>;
    generateReceiptPdf(receipt: Receipt, invoice: Invoice): Promise<string>;
    private addFmcHeader;
    private addFmcFooter;
    private validateInvoiceInputs;
    private sanitizeFilename;
    private getSafeFilePath;
    deletePdfFile(pdfUrl: string): Promise<void>;
}
