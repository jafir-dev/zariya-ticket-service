"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var PdfGenerationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfGenerationService = void 0;
const common_1 = require("@nestjs/common");
const pdfkit_1 = __importDefault(require("pdfkit"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let PdfGenerationService = PdfGenerationService_1 = class PdfGenerationService {
    constructor() {
        this.logger = new common_1.Logger(PdfGenerationService_1.name);
        this.uploadsDir = path.join(process.cwd(), 'uploads', 'invoices');
        if (!fs.existsSync(this.uploadsDir)) {
            fs.mkdirSync(this.uploadsDir, { recursive: true });
        }
    }
    async generateInvoicePdf(invoice, ticket, quote, tenantName, supervisorName) {
        this.validateInvoiceInputs(invoice, ticket, quote, tenantName, supervisorName);
        return new Promise((resolve, reject) => {
            try {
                const sanitizedInvoiceNumber = this.sanitizeFilename(invoice.invoiceNumber);
                const fileName = `invoice-${sanitizedInvoiceNumber}.pdf`;
                const filePath = this.getSafeFilePath(fileName);
                const doc = new pdfkit_1.default({
                    margin: 50,
                    size: 'A4'
                });
                const stream = fs.createWriteStream(filePath);
                doc.pipe(stream);
                this.addFmcHeader(doc);
                doc.fontSize(24)
                    .font('Helvetica-Bold')
                    .fillColor('#2c3e50')
                    .text('INVOICE', { align: 'right' });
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
                doc.fontSize(10)
                    .font('Helvetica')
                    .fillColor('#7f8c8d')
                    .text('Payment Terms: Due within 30 days')
                    .text('Late payments subject to additional fees')
                    .moveDown();
                this.addFmcFooter(doc);
                stream.on('finish', () => {
                    const pdfUrl = `/uploads/invoices/${fileName}`;
                    resolve(pdfUrl);
                });
                doc.end();
            }
            catch (error) {
                this.logger.error('Error generating PDF:', error);
                reject(error);
            }
        });
    }
    async generateReceiptPdf(receipt, invoice) {
        return new Promise((resolve, reject) => {
            try {
                const fileName = `receipt-${receipt.receiptNumber}.pdf`;
                const filePath = path.join(this.uploadsDir, fileName);
                const doc = new pdfkit_1.default({
                    margin: 50,
                    size: 'A4'
                });
                const stream = fs.createWriteStream(filePath);
                doc.pipe(stream);
                this.addFmcHeader(doc);
                doc.fontSize(24)
                    .font('Helvetica-Bold')
                    .fillColor('#27ae60')
                    .text('PAYMENT RECEIPT', { align: 'right' });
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
                this.addFmcFooter(doc);
                stream.on('finish', () => {
                    const pdfUrl = `/uploads/invoices/${fileName}`;
                    resolve(pdfUrl);
                });
                doc.end();
            }
            catch (error) {
                this.logger.error('Error generating receipt PDF:', error);
                reject(error);
            }
        });
    }
    addFmcHeader(doc) {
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
    addFmcFooter(doc) {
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
    validateInvoiceInputs(invoice, ticket, quote, tenantName, supervisorName) {
        if (!invoice.invoiceNumber || typeof invoice.invoiceNumber !== 'string') {
            throw new common_1.BadRequestException('Invalid invoice number');
        }
        const invoiceNumberPattern = /^INV-\d{6}-\d{4}$/;
        if (!invoiceNumberPattern.test(invoice.invoiceNumber)) {
            throw new common_1.BadRequestException('Invalid invoice number format');
        }
        if (!invoice.amount || invoice.amount <= 0 || invoice.amount > 1000000) {
            throw new common_1.BadRequestException('Invalid invoice amount');
        }
        if (!tenantName || tenantName.length > 100) {
            throw new common_1.BadRequestException('Invalid tenant name');
        }
        if (!supervisorName || supervisorName.length > 100) {
            throw new common_1.BadRequestException('Invalid supervisor name');
        }
        if (!ticket.title || ticket.title.length > 200) {
            throw new common_1.BadRequestException('Invalid ticket title');
        }
        if (!quote.totalCost || quote.totalCost <= 0) {
            throw new common_1.BadRequestException('Invalid quote total cost');
        }
    }
    sanitizeFilename(filename) {
        return filename
            .replace(/[\/\\:*?"<>|]/g, '_')
            .replace(/\.\./g, '_')
            .replace(/^\./, '_')
            .substring(0, 50);
    }
    getSafeFilePath(filename) {
        const sanitizedFilename = this.sanitizeFilename(filename);
        const filePath = path.join(this.uploadsDir, sanitizedFilename);
        const normalizedPath = path.normalize(filePath);
        if (!normalizedPath.startsWith(this.uploadsDir)) {
            throw new common_1.BadRequestException('Invalid file path');
        }
        return normalizedPath;
    }
    async deletePdfFile(pdfUrl) {
        try {
            const fileName = path.basename(pdfUrl);
            const filePath = path.join(this.uploadsDir, fileName);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                this.logger.log(`Deleted PDF file: ${filePath}`);
            }
        }
        catch (error) {
            this.logger.error(`Error deleting PDF file ${pdfUrl}:`, error);
        }
    }
};
exports.PdfGenerationService = PdfGenerationService;
exports.PdfGenerationService = PdfGenerationService = PdfGenerationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], PdfGenerationService);
//# sourceMappingURL=pdf-generation.service.js.map