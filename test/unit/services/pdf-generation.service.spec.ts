import { Test, TestingModule } from '@nestjs/testing';
import { PdfGenerationService } from '../../../src/services/pdf-generation.service';
import { Invoice } from '../../../src/entities/invoice.entity';
import { Receipt } from '../../../src/entities/receipt.entity';
import { Ticket } from '../../../src/entities/ticket.entity';
import { Quote } from '../../../src/entities/quote.entity';
import * as fs from 'fs';
import * as path from 'path';

describe('PdfGenerationService', () => {
  let service: PdfGenerationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PdfGenerationService],
    }).compile();

    service = module.get<PdfGenerationService>(PdfGenerationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateInvoicePdf', () => {
    it('should generate invoice PDF successfully', async () => {
      // Mock test data
      const mockInvoice: Partial<Invoice> = {
        id: 'test-invoice-id',
        invoiceNumber: 'INV-202510-0001',
        amount: 150.00,
        status: 'GENERATED' as any,
        generatedAt: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      };

      const mockTicket: Partial<Ticket> = {
        id: 'test-ticket-id',
        title: 'Fix Leaking Faucet',
        description: 'Kitchen faucet is leaking and needs repair',
        propertyName: 'Sunset Apartments',
        unitNumber: '101',
        floor: '1',
      };

      const mockQuote: Partial<Quote> = {
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
        description: 'Labor: 2 hours at $50/hour, Parts: $50',
      };

      const tenantName = 'John Doe';
      const supervisorName = 'Jane Smith';

      // Mock fs methods
      jest.spyOn(fs, 'existsSync').mockReturnValue(true);
      const mockWriteStream = {
        on: jest.fn().mockImplementation(function(event, handler) {
          if (event === 'finish') {
            handler();
          }
          return this;
        }),
        end: jest.fn(),
      };
      jest.spyOn(fs, 'createWriteStream').mockReturnValue(mockWriteStream as any);

      // Mock PDFDocument
      const mockDoc = {
        pipe: jest.fn(),
        fontSize: jest.fn().mockReturnThis(),
        font: jest.fn().mockReturnThis(),
        fillColor: jest.fn().mockReturnThis(),
        text: jest.fn().mockReturnThis(),
        moveDown: jest.fn().mockReturnThis(),
        moveTo: jest.fn().mockReturnThis(),
        lineTo: jest.fn().mockReturnThis(),
        strokeColor: jest.fn().mockReturnThis(),
        lineWidth: jest.fn().mockReturnThis(),
        stroke: jest.fn().mockReturnThis(),
      };

      jest.mock('pdfkit', () => ({
        PDFDocument: jest.fn().mockImplementation(() => mockDoc),
      }));

      const result = await service.generateInvoicePdf(
        mockInvoice as Invoice,
        mockTicket as Ticket,
        mockQuote as Quote,
        tenantName,
        supervisorName
      );

      expect(result).toBe('/uploads/invoices/invoice-INV-202510-0001.pdf');
      expect(fs.createWriteStream).toHaveBeenCalledWith(
        path.join(process.cwd(), 'uploads', 'invoices', 'invoice-INV-202510-0001.pdf')
      );
    });

    it('should handle PDF generation errors', async () => {
      const mockInvoice: Partial<Invoice> = {
        id: 'test-invoice-id',
        invoiceNumber: 'INV-202510-0001',
        amount: 150.00,
        status: 'GENERATED' as any,
      };

      const mockTicket: Partial<Ticket> = {
        id: 'test-ticket-id',
        title: 'Fix Leaking Faucet',
      };

      const mockQuote: Partial<Quote> = {
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
      };

      // Mock fs.existsSync to return false to trigger directory creation
      jest.spyOn(fs, 'existsSync').mockReturnValue(false);
      jest.spyOn(fs, 'mkdirSync').mockImplementation(jest.fn());

      // Mock createWriteStream to throw an error
      jest.spyOn(fs, 'createWriteStream').mockImplementation(() => {
        throw new Error('Mock error');
      });

      await expect(
        service.generateInvoicePdf(
          mockInvoice as Invoice,
          mockTicket as Ticket,
          mockQuote as Quote,
          'John Doe',
          'Jane Smith'
        )
      ).rejects.toThrow('Mock error');
    });
  });

  describe('generateReceiptPdf', () => {
    it('should generate receipt PDF successfully', async () => {
      const mockReceipt: Partial<Receipt> = {
        id: 'test-receipt-id',
        receiptNumber: 'REC-202510-0001',
        amount: 150.00,
        paymentMethod: 'Credit Card',
        transactionId: 'txn_123456',
        createdAt: new Date(),
      };

      const mockInvoice: Partial<Invoice> = {
        invoiceNumber: 'INV-202510-0001',
        amount: 150.00,
      };

      // Mock file system operations
      jest.spyOn(fs, 'existsSync').mockReturnValue(true);
      const mockWriteStream = {
        on: jest.fn().mockImplementation(function(event, handler) {
          if (event === 'finish') {
            handler();
          }
          return this;
        }),
        end: jest.fn(),
      };
      jest.spyOn(fs, 'createWriteStream').mockReturnValue(mockWriteStream as any);

      const result = await service.generateReceiptPdf(
        mockReceipt as Receipt,
        mockInvoice as Invoice
      );

      expect(result).toBe('/uploads/invoices/receipt-REC-202510-0001.pdf');
    });
  });

  describe('deletePdfFile', () => {
    it('should delete existing PDF file', async () => {
      const pdfUrl = '/uploads/invoices/test-invoice.pdf';
      const mockFilePath = path.join(process.cwd(), 'uploads', 'invoices', 'test-invoice.pdf');

      jest.spyOn(fs, 'existsSync').mockReturnValue(true);
      jest.spyOn(fs, 'unlinkSync').mockImplementation(jest.fn());

      await service.deletePdfFile(pdfUrl);

      expect(fs.existsSync).toHaveBeenCalledWith(mockFilePath);
      expect(fs.unlinkSync).toHaveBeenCalledWith(mockFilePath);
    });

    it('should handle non-existent PDF file', async () => {
      const pdfUrl = '/uploads/invoices/non-existent.pdf';

      jest.spyOn(fs, 'existsSync').mockReturnValue(false);
      jest.spyOn(fs, 'unlinkSync').mockImplementation(jest.fn());

      await service.deletePdfFile(pdfUrl);

      expect(fs.existsSync).toHaveBeenCalled();
      expect(fs.unlinkSync).not.toHaveBeenCalled();
    });
  });
});