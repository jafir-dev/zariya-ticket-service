import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { Ticket } from '../entities/ticket.entity';
import { Quote } from '../entities/quote.entity';

@Injectable()
export class PdfGenerationService {
  private readonly logger = new Logger(PdfGenerationService.name);
  private readonly uploadsDir = path.join(process.cwd(), 'uploads', 'invoices');

  constructor() {
    // Ensure uploads directory exists
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async generateInvoicePdf(invoice: Invoice, ticket: Ticket, quote: Quote, tenantName: string, supervisorName: string): Promise<string> {
    // Validate inputs
    this.validateInvoiceInputs(invoice, ticket, quote, tenantName, supervisorName);

    return new Promise((resolve, reject) => {
      try {
        // Sanitize filename to prevent path traversal
        const sanitizedInvoiceNumber = this.sanitizeFilename(invoice.invoiceNumber);
        const fileName = `invoice-${sanitizedInvoiceNumber}.pdf`;
        const filePath = this.getSafeFilePath(fileName);

        const doc = new PDFDocument({
          margin: 50,
          size: 'A4'
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // FMC Branding Header
        this.addFmcHeader(doc);

        // Invoice Title
        doc.fontSize(24)
           .font('Helvetica-Bold')
           .fillColor('#2c3e50')
           .text('INVOICE', { align: 'right' });

        // Invoice Details
        doc.fontSize(12)
           .font('Helvetica')
           .fillColor('#34495e')
           .text(`Invoice Number: ${invoice.invoiceNumber}`, { continued: true })
           .text(`Date: ${invoice.generatedAt.toLocaleDateString()}`, { align: 'right' })
           .moveDown();

        doc.text(`Due Date: ${invoice.dueDate ? invoice.dueDate.toLocaleDateString() : 'N/A'}`)
           .text(`Status: ${invoice.status}`, { continued: true })
           .text(`Amount: $${invoice.amount.toFixed(2)}`, { align: 'right' })
           .moveDown();

        // Bill To Section
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .fillColor('#2c3e50')
           .text('Bill To:')
           .moveDown(0.5);

        doc.fontSize(11)
           .font('Helvetica')
           .fillColor('#34495e')
           .text(tenantName)
           .text(ticket.propertyName)
           .text(ticket.unitNumber ? `Unit: ${ticket.unitNumber}` : '')
           .text(ticket.floor ? `Floor: ${ticket.floor}` : '')
           .moveDown();

        // Service Details
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .fillColor('#2c3e50')
           .text('Service Details:')
           .moveDown(0.5);

        doc.fontSize(11)
           .font('Helvetica')
           .fillColor('#34495e')
           .text(`Ticket ID: ${ticket.id}`)
           .text(`Service: ${ticket.title}`)
           .text(`Description: ${ticket.description}`)
           .moveDown();

        // Cost Breakdown
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .fillColor('#2c3e50')
           .text('Cost Breakdown:')
           .moveDown(0.5);

        doc.fontSize(11)
           .font('Helvetica')
           .fillColor('#34495e')
           .text(`Labor Cost: $${quote.laborCost.toFixed(2)}`)
           .text(`Material Cost: $${quote.materialCost.toFixed(2)}`)
           .moveDown();

        // Total Line
        doc.moveTo(50, doc.y)
           .lineTo(550, doc.y)
           .strokeColor('#2c3e50')
           .lineWidth(1)
           .stroke();

        doc.fontSize(12)
           .font('Helvetica-Bold')
           .fillColor('#2c3e50')
           .text(`Total Amount: $${invoice.amount.toFixed(2)}`, { align: 'right' })
           .moveDown();

        // Payment Information
        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#7f8c8d')
           .text('Payment Terms: Due within 30 days')
           .text('Late payments subject to additional fees')
           .moveDown();

        // Footer
        this.addFmcFooter(doc);

        stream.on('finish', () => {
          const pdfUrl = `/uploads/invoices/${fileName}`;
          resolve(pdfUrl);
        });

        doc.end();
      } catch (error) {
        this.logger.error('Error generating PDF:', error);
        reject(error);
      }
    });
  }

  async generateReceiptPdf(receipt: Receipt, invoice: Invoice): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `receipt-${receipt.receiptNumber}.pdf`;
        const filePath = path.join(this.uploadsDir, fileName);

        const doc = new PDFDocument({
          margin: 50,
          size: 'A4'
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // FMC Branding Header
        this.addFmcHeader(doc);

        // Receipt Title
        doc.fontSize(24)
           .font('Helvetica-Bold')
           .fillColor('#27ae60')
           .text('PAYMENT RECEIPT', { align: 'right' });

        // Receipt Details
        doc.fontSize(12)
           .font('Helvetica')
           .fillColor('#34495e')
           .text(`Receipt Number: ${receipt.receiptNumber}`, { continued: true })
           .text(`Date: ${receipt.createdAt.toLocaleDateString()}`, { align: 'right' })
           .moveDown();

        doc.text(`Invoice Number: ${invoice.invoiceNumber}`)
           .text(`Payment Method: ${receipt.paymentMethod || 'N/A'}`)
           .text(`Transaction ID: ${receipt.transactionId || 'N/A'}`, { continued: true })
           .text(`Amount: $${receipt.amount.toFixed(2)}`, { align: 'right' })
           .moveDown();

        // Payment Confirmation
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .fillColor('#27ae60')
           .text('Payment Confirmation')
           .moveDown(0.5);

        doc.fontSize(11)
           .font('Helvetica')
           .fillColor('#34495e')
           .text('Thank you for your payment. Your invoice has been marked as paid.')
           .moveDown();

        // Footer
        this.addFmcFooter(doc);

        stream.on('finish', () => {
          const pdfUrl = `/uploads/invoices/${fileName}`;
          resolve(pdfUrl);
        });

        doc.end();
      } catch (error) {
        this.logger.error('Error generating receipt PDF:', error);
        reject(error);
      }
    });
  }

  private addFmcHeader(doc: PDFKit.PDFDocument): void {
    // FMC Logo Placeholder (in real implementation, you'd add actual logo)
    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#3498db')
       .text('Facility Management Company', { align: 'left' });

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#7f8c8d')
       .text('123 Facility Management Lane')
       .text('Suite 100, Business City, BC 12345')
       .text('Phone: (555) 123-4567')
       .text('Email: billing@facilitymanagement.com')
       .moveDown();
  }

  private addFmcFooter(doc: PDFKit.PDFDocument): void {
    const oldY = doc.y;

    doc.moveTo(50, oldY + 20)
       .lineTo(550, oldY + 20)
       .strokeColor('#bdc3c7')
       .lineWidth(0.5)
       .stroke();

    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#95a5a6')
       .text('Facility Management Company © 2025 | All rights reserved', { align: 'center' })
       .text('For questions about this invoice, please contact billing@facilitymanagement.com', { align: 'center' });
  }

  /**
   * Validate invoice inputs for security
   */
  private validateInvoiceInputs(invoice: Invoice, ticket: Ticket, quote: Quote, tenantName: string, supervisorName: string): void {
    // Validate invoice number format
    if (!invoice.invoiceNumber || typeof invoice.invoiceNumber !== 'string') {
      throw new BadRequestException('Invalid invoice number');
    }

    // Validate invoice number pattern (INV-YYYYMM-XXXX)
    const invoiceNumberPattern = /^INV-\d{6}-\d{4}$/;
    if (!invoiceNumberPattern.test(invoice.invoiceNumber)) {
      throw new BadRequestException('Invalid invoice number format');
    }

    // Validate amount
    if (!invoice.amount || invoice.amount <= 0 || invoice.amount > 1000000) {
      throw new BadRequestException('Invalid invoice amount');
    }

    // Validate tenant and supervisor names
    if (!tenantName || tenantName.length > 100) {
      throw new BadRequestException('Invalid tenant name');
    }

    if (!supervisorName || supervisorName.length > 100) {
      throw new BadRequestException('Invalid supervisor name');
    }

    // Validate ticket and quote data
    if (!ticket.title || ticket.title.length > 200) {
      throw new BadRequestException('Invalid ticket title');
    }

    if (!quote.totalCost || quote.totalCost <= 0) {
      throw new BadRequestException('Invalid quote total cost');
    }
  }

  /**
   * Sanitize filename to prevent path traversal attacks
   */
  private sanitizeFilename(filename: string): string {
    // Remove path traversal characters
    return filename
      .replace(/[\/\\:*?"<>|]/g, '_') // Replace invalid chars with underscore
      .replace(/\.\./g, '_') // Replace double dots
      .replace(/^\./, '_') // Replace leading dot
      .substring(0, 50); // Limit length
  }

  /**
   * Get safe file path to prevent directory traversal
   */
  private getSafeFilePath(filename: string): string {
    // Ensure filename doesn't contain path traversal
    const sanitizedFilename = this.sanitizeFilename(filename);

    // Join with uploads directory and normalize path
    const filePath = path.join(this.uploadsDir, sanitizedFilename);
    const normalizedPath = path.normalize(filePath);

    // Verify the path is still within the uploads directory
    if (!normalizedPath.startsWith(this.uploadsDir)) {
      throw new BadRequestException('Invalid file path');
    }

    return normalizedPath;
  }

  async deletePdfFile(pdfUrl: string): Promise<void> {
    try {
      const fileName = path.basename(pdfUrl);
      const filePath = path.join(this.uploadsDir, fileName);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        this.logger.log(`Deleted PDF file: ${filePath}`);
      }
    } catch (error) {
      this.logger.error(`Error deleting PDF file ${pdfUrl}:`, error);
    }
  }
}