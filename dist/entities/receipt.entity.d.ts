import { Invoice } from './invoice.entity';
export declare class Receipt {
    id: string;
    receiptNumber: string;
    invoiceId: string;
    amount: number;
    paymentMethod: string;
    transactionId: string;
    notes: string;
    pdfUrl: string;
    createdAt: Date;
    updatedAt: Date;
    invoice: Invoice;
}
