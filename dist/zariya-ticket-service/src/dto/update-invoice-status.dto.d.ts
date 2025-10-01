import { InvoiceStatus } from '../entities/invoice.entity';
export declare class UpdateInvoiceStatusDto {
    status: InvoiceStatus;
    notes?: string;
}
