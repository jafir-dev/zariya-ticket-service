"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var InvoiceService_1;
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const invoice_entity_1 = require("../entities/invoice.entity");
const receipt_entity_1 = require("../entities/receipt.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const quote_entity_1 = require("../entities/quote.entity");
const pdf_generation_service_1 = require("./pdf-generation.service");
const notification_service_1 = require("../services/notification.service");
const enhanced_notification_service_1 = require("./enhanced-notification.service");
const user_service_1 = require("../../zariya-user-service/src/services/user.service");
const invoice_monitoring_service_1 = require("./invoice-monitoring.service");
const invoice_entity_2 = require("../entities/invoice.entity");
let InvoiceService = InvoiceService_1 = class InvoiceService {
    constructor(invoiceRepository, receiptRepository, ticketRepository, quoteRepository, pdfGenerationService, notificationService, enhancedNotificationService, userService, monitoringService) {
        this.invoiceRepository = invoiceRepository;
        this.receiptRepository = receiptRepository;
        this.ticketRepository = ticketRepository;
        this.quoteRepository = quoteRepository;
        this.pdfGenerationService = pdfGenerationService;
        this.notificationService = notificationService;
        this.enhancedNotificationService = enhancedNotificationService;
        this.userService = userService;
        this.monitoringService = monitoringService;
        this.logger = new common_1.Logger(InvoiceService_1.name);
    }
    async generateInvoiceForCompletedTicket(ticketId) {
        const startTime = Date.now();
        try {
            const ticket = await this.ticketRepository.findOne({
                where: { id: ticketId },
                relations: ['quote', 'creator', 'supervisor']
            });
            if (!ticket) {
                throw new common_1.NotFoundException(`Ticket with ID ${ticketId} not found`);
            }
            if (ticket.status !== 'COMPLETED') {
                throw new common_1.BadRequestException(`Ticket must be completed to generate invoice. Current status: ${ticket.status}`);
            }
            if (!ticket.quotes || ticket.quotes.length === 0 || ticket.quotes[0].status !== 'APPROVED') {
                throw new common_1.BadRequestException('Ticket must have an approved quote to generate invoice');
            }
            const existingInvoice = await this.invoiceRepository.findOne({
                where: { ticketId: ticket.id }
            });
            if (existingInvoice) {
                this.logger.warn(`Invoice already exists for ticket ${ticketId}`);
                return existingInvoice;
            }
            const invoiceNumber = await this.generateInvoiceNumber();
            const invoice = this.invoiceRepository.create({
                invoiceNumber,
                ticketId: ticket.id,
                quoteId: ticket.quotes[0].id,
                tenantId: ticket.creatorId,
                supervisorId: ticket.supervisorId,
                amount: ticket.quotes[0].totalCost,
                status: invoice_entity_2.InvoiceStatus.GENERATED,
                dueDate: this.calculateDueDate(),
                generatedAt: new Date(),
            });
            const savedInvoice = await this.invoiceRepository.save(invoice);
            const tenantProfile = await this.userService.getUserProfile(ticket.creatorId);
            const supervisorProfile = await this.userService.getUserProfile(ticket.supervisorId);
            const pdfUrl = await this.pdfGenerationService.generateInvoicePdf(savedInvoice, ticket, ticket.quotes[0], `${tenantProfile.firstName} ${tenantProfile.lastName}`, `${supervisorProfile.firstName} ${supervisorProfile.lastName}`);
            savedInvoice.pdfUrl = pdfUrl;
            await this.invoiceRepository.save(savedInvoice);
            await this.enhancedNotificationService.sendInvoiceNotificationWithPreferences(savedInvoice, pdfUrl);
            this.logger.log(`Generated invoice ${invoiceNumber} for ticket ${ticketId}`);
            return savedInvoice;
        }
        catch (error) {
            this.logger.error(`Error generating invoice for ticket ${ticketId}:`, error);
            throw error;
        }
    }
    async getInvoiceById(id) {
        const invoice = await this.invoiceRepository.findOne({
            where: { id },
            relations: ['ticket', 'quote', 'tenant', 'supervisor', 'receipts']
        });
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice with ID ${id} not found`);
        }
        return invoice;
    }
    async getInvoicesByUser(userId, role) {
        let whereCondition = {};
        if (role === 'TENANT') {
            whereCondition = { tenantId: userId };
        }
        else if (role === 'SUPERVISOR') {
            whereCondition = { supervisorId: userId };
        }
        else {
            throw new common_1.BadRequestException('Invalid role for invoice retrieval');
        }
        return this.invoiceRepository.find({
            where: whereCondition,
            relations: ['ticket', 'quote'],
            order: { createdAt: 'DESC' }
        });
    }
    async updateInvoiceStatus(id, status, notes) {
        const invoice = await this.getInvoiceById(id);
        invoice.status = status;
        if (notes) {
            invoice.notes = notes;
        }
        if (status === invoice_entity_2.InvoiceStatus.SENT) {
            invoice.sentAt = new Date();
        }
        else if (status === invoice_entity_2.InvoiceStatus.PAID) {
            invoice.paidAt = new Date();
        }
        const updatedInvoice = await this.invoiceRepository.save(invoice);
        if (status === invoice_entity_2.InvoiceStatus.PAID) {
            await this.notifySupervisorInvoicePaid(updatedInvoice);
        }
        return updatedInvoice;
    }
    async createReceipt(invoiceId, paymentMethod, transactionId, notes) {
        const invoice = await this.getInvoiceById(invoiceId);
        if (invoice.status !== invoice_entity_2.InvoiceStatus.SENT && invoice.status !== invoice_entity_2.InvoiceStatus.OVERDUE) {
            throw new common_1.BadRequestException('Invoice must be sent or overdue to create receipt');
        }
        const receiptNumber = await this.generateReceiptNumber();
        const receipt = this.receiptRepository.create({
            receiptNumber,
            invoiceId: invoice.id,
            amount: invoice.amount,
            paymentMethod,
            transactionId,
            notes,
        });
        const savedReceipt = await this.receiptRepository.save(receipt);
        const pdfUrl = await this.pdfGenerationService.generateReceiptPdf(savedReceipt, invoice);
        savedReceipt.pdfUrl = pdfUrl;
        await this.receiptRepository.save(savedReceipt);
        await this.updateInvoiceStatus(invoice.id, invoice_entity_2.InvoiceStatus.PAID, notes);
        await this.enhancedNotificationService.sendPaymentReceiptNotificationWithPreferences(savedReceipt, invoice, pdfUrl);
        this.logger.log(`Created receipt ${receiptNumber} for invoice ${invoice.invoiceNumber}`);
        return savedReceipt;
    }
    async getReceiptById(id) {
        const receipt = await this.receiptRepository.findOne({
            where: { id },
            relations: ['invoice']
        });
        if (!receipt) {
            throw new common_1.NotFoundException(`Receipt with ID ${id} not found`);
        }
        return receipt;
    }
    async getInvoicePdfUrl(id) {
        const invoice = await this.getInvoiceById(id);
        if (!invoice.pdfUrl) {
            throw new common_1.NotFoundException(`PDF not available for invoice ${id}`);
        }
        return invoice.pdfUrl;
    }
    async getReceiptPdfUrl(id) {
        const receipt = await this.getReceiptById(id);
        if (!receipt.pdfUrl) {
            throw new common_1.NotFoundException(`PDF not available for receipt ${id}`);
        }
        return receipt.pdfUrl;
    }
    async generateInvoiceNumber() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const count = await this.invoiceRepository.count({
            where: {
                createdAt: (0, typeorm_2.Between)(new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 1))
            }
        });
        const sequence = String(count + 1).padStart(4, '0');
        return `INV-${year}${month}-${sequence}`;
    }
    async generateReceiptNumber() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const count = await this.receiptRepository.count({
            where: {
                createdAt: (0, typeorm_2.Between)(new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 1))
            }
        });
        const sequence = String(count + 1).padStart(4, '0');
        return `REC-${year}${month}-${sequence}`;
    }
    calculateDueDate() {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);
        return dueDate;
    }
    async sendInvoiceEmail(invoice, ticket, tenantEmail) {
        try {
            const subject = `Invoice ${invoice.invoiceNumber} for Service Request`;
            const text = `Dear Tenant,\n\nYour invoice ${invoice.invoiceNumber} for service request "${ticket.title}" is now available.\n\nAmount: $${invoice.amount.toFixed(2)}\nDue Date: ${invoice.dueDate.toLocaleDateString()}\n\nYou can download the invoice from your portal.\n\nThank you,\nFacility Management Company`;
            await this.notificationService.sendEmail(tenantEmail, subject, text, {
                invoiceId: invoice.id,
                ticketId: ticket.id
            });
            await this.updateInvoiceStatus(invoice.id, invoice_entity_2.InvoiceStatus.SENT);
        }
        catch (error) {
            this.logger.error(`Error sending invoice email for ${invoice.invoiceNumber}:`, error);
        }
    }
    async notifySupervisorInvoicePaid(invoice) {
        try {
            const supervisor = await this.userService.getUserProfile(invoice.supervisorId);
            const subject = `Invoice ${invoice.invoiceNumber} Paid`;
            const text = `Invoice ${invoice.invoiceNumber} has been paid in full. Amount: $${invoice.amount.toFixed(2)}`;
            await this.notificationService.sendEmail(supervisor.email, subject, text, {
                invoiceId: invoice.id,
                status: 'PAID'
            });
        }
        catch (error) {
            this.logger.error(`Error notifying supervisor about paid invoice ${invoice.invoiceNumber}:`, error);
        }
    }
};
exports.InvoiceService = InvoiceService;
exports.InvoiceService = InvoiceService = InvoiceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __param(1, (0, typeorm_1.InjectRepository)(receipt_entity_1.Receipt)),
    __param(2, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(3, (0, typeorm_1.InjectRepository)(quote_entity_1.Quote)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        pdf_generation_service_1.PdfGenerationService,
        notification_service_1.NotificationService,
        enhanced_notification_service_1.EnhancedNotificationService, typeof (_a = typeof user_service_1.UserService !== "undefined" && user_service_1.UserService) === "function" ? _a : Object, invoice_monitoring_service_1.InvoiceMonitoringService])
], InvoiceService);
//# sourceMappingURL=invoice.service.js.map