import { HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { InvoiceService } from '../services/invoice.service';
import { InvoiceStatus } from '../entities/invoice.entity';
export declare class InvoiceController {
    private readonly invoiceService;
    constructor(invoiceService: InvoiceService);
    getInvoice(id: string, req: any): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: import("../entities/invoice.entity").Invoice;
    }>;
    getUserInvoices(req: any): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: import("../entities/invoice.entity").Invoice[];
    }>;
    downloadInvoice(id: string, req: any, res: Response): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: {
            downloadUrl: string;
        };
    }>;
    updateInvoiceStatus(id: string, updateStatusDto: UpdateStatusDto, req: any): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: import("../entities/invoice.entity").Invoice;
    }>;
    createReceipt(id: string, createReceiptDto: CreateReceiptDto, req: any): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: import("../entities/receipt.entity").Receipt;
    }>;
    getReceipt(id: string, req: any): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: import("../entities/receipt.entity").Receipt;
    }>;
    downloadReceipt(id: string, req: any, res: Response): Promise<{
        statusCode: HttpStatus;
        message: string;
        data: {
            downloadUrl: string;
        };
    }>;
}
export declare class UpdateStatusDto {
    status: InvoiceStatus;
    notes?: string;
}
export declare class CreateReceiptDto {
    paymentMethod: string;
    transactionId?: string;
    notes?: string;
}
