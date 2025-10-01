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
var NotificationService_1;
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const mailer_1 = require("@nestjs-modules/mailer");
let NotificationService = NotificationService_1 = class NotificationService {
    constructor(userRepository, ticketRepository, mailerService) {
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.mailerService = mailerService;
        this.logger = new common_1.Logger(NotificationService_1.name);
    }
    async sendMaterialsReadyNotification(materialRequest) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: materialRequest.ticketId },
            relations: ['assignee', 'supervisor'],
        });
        if (!ticket) {
            return;
        }
        const recipients = [];
        if (ticket.assignee) {
            recipients.push(ticket.assignee);
        }
        if (ticket.supervisor) {
            recipients.push(ticket.supervisor);
        }
        const notification = {
            type: 'MATERIALS_READY',
            materialRequestId: materialRequest.id,
            ticketId: materialRequest.ticketId,
            message: `Materials ready for ticket #${ticket.id}: ${materialRequest.materialName}`,
            recipients,
            data: {
                materialName: materialRequest.materialName,
                quantity: materialRequest.quantity,
                status: materialRequest.status,
                technicianId: ticket.assignee?.id,
                supervisorId: ticket.supervisor?.id,
            },
        };
        await this.sendNotification(notification);
    }
    async sendStatusUpdateNotification(materialRequest, oldStatus, updatedBy) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: materialRequest.ticketId },
            relations: ['assignee', 'supervisor', 'creator'],
        });
        if (!ticket) {
            return;
        }
        const recipients = [];
        const requester = await this.userRepository.findOne({
            where: { id: materialRequest.requestedBy },
        });
        if (requester) {
            recipients.push(requester);
        }
        if (ticket.assignee && ticket.assignee.id !== materialRequest.requestedBy) {
            recipients.push(ticket.assignee);
        }
        if (ticket.supervisor && ticket.supervisor.id !== materialRequest.requestedBy) {
            recipients.push(ticket.supervisor);
        }
        const notification = {
            type: 'STATUS_UPDATE',
            materialRequestId: materialRequest.id,
            ticketId: materialRequest.ticketId,
            message: `Material request status updated from ${oldStatus} to ${materialRequest.status} for ${materialRequest.materialName}`,
            recipients,
            data: {
                materialName: materialRequest.materialName,
                quantity: materialRequest.quantity,
                status: materialRequest.status,
                technicianId: ticket.assignee?.id,
                supervisorId: ticket.supervisor?.id,
            },
        };
        await this.sendNotification(notification);
    }
    async sendRequestCreatedNotification(materialRequest) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: materialRequest.ticketId },
            relations: ['assignee', 'supervisor'],
        });
        if (!ticket) {
            return;
        }
        const recipients = [];
        const procurementUsers = await this.userRepository.find({
            where: { role: 'PROCUREMENT' },
        });
        recipients.push(...procurementUsers);
        if (ticket.supervisor) {
            recipients.push(ticket.supervisor);
        }
        const notification = {
            type: 'REQUEST_CREATED',
            materialRequestId: materialRequest.id,
            ticketId: materialRequest.ticketId,
            message: `New material request created for ticket #${ticket.id}: ${materialRequest.materialName}`,
            recipients,
            data: {
                materialName: materialRequest.materialName,
                quantity: materialRequest.quantity,
                status: materialRequest.status,
                technicianId: ticket.assignee?.id,
                supervisorId: ticket.supervisor?.id,
            },
        };
        await this.sendNotification(notification);
    }
    async sendInvoiceNotification(invoice, tenant, pdfPath) {
        try {
            const notification = {
                type: 'INVOICE_GENERATED',
                invoiceId: invoice.id,
                ticketId: invoice.ticketId,
                message: `New invoice ${invoice.invoiceNumber} generated for ticket #${invoice.ticketId}`,
                recipients: [tenant],
                data: {
                    invoiceNumber: invoice.invoiceNumber,
                    invoiceAmount: parseFloat(invoice.amount.toString()),
                    dueDate: invoice.dueDate,
                    pdfPath,
                },
            };
            await this.sendInvoiceEmail(tenant, invoice, pdfPath);
            await this.sendNotification(notification);
            this.logger.log(`Invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send invoice notification for invoice ${invoice.invoiceNumber}:`, error);
            throw error;
        }
    }
    async sendOverdueInvoiceNotification(invoice, tenant) {
        try {
            const notification = {
                type: 'INVOICE_OVERDUE',
                invoiceId: invoice.id,
                ticketId: invoice.ticketId,
                message: `Invoice ${invoice.invoiceNumber} is overdue`,
                recipients: [tenant],
                data: {
                    invoiceNumber: invoice.invoiceNumber,
                    invoiceAmount: parseFloat(invoice.amount.toString()),
                    dueDate: invoice.dueDate,
                },
            };
            await this.sendOverdueInvoiceEmail(tenant, invoice);
            await this.sendNotification(notification);
            this.logger.log(`Overdue invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send overdue invoice notification for invoice ${invoice.invoiceNumber}:`, error);
            throw error;
        }
    }
    async sendPaymentReceiptNotification(receipt, invoice, tenant, pdfPath) {
        try {
            const notification = {
                type: 'PAYMENT_RECEIVED',
                receiptId: receipt.id,
                invoiceId: invoice.id,
                ticketId: invoice.ticketId,
                message: `Payment received for invoice ${invoice.invoiceNumber}`,
                recipients: [tenant],
                data: {
                    invoiceNumber: invoice.invoiceNumber,
                    receiptNumber: receipt.receiptNumber,
                    invoiceAmount: parseFloat(invoice.amount.toString()),
                    paymentMethod: receipt.paymentMethod,
                    pdfPath,
                },
            };
            await this.sendReceiptEmail(tenant, invoice, receipt, pdfPath);
            await this.sendNotification(notification);
            this.logger.log(`Payment receipt notification sent to tenant ${tenant.email} for receipt ${receipt.receiptNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send payment receipt notification for receipt ${receipt.receiptNumber}:`, error);
            throw error;
        }
    }
    async sendInvoiceEmail(tenant, invoice, pdfPath) {
        try {
            await this.mailerService.sendMail({
                to: tenant.email,
                subject: `Invoice ${invoice.invoiceNumber} from FMC Facility Management`,
                template: 'invoice',
                context: {
                    tenantName: `${tenant.firstName} ${tenant.lastName}`,
                    invoiceNumber: invoice.invoiceNumber,
                    invoiceAmount: invoice.amount,
                    dueDate: invoice.dueDate,
                    ticketId: invoice.ticketId,
                    propertyName: 'Your Property',
                    currentYear: new Date().getFullYear(),
                },
                attachments: [
                    {
                        filename: `${invoice.invoiceNumber}.pdf`,
                        path: pdfPath,
                    },
                ],
            });
        }
        catch (error) {
            this.logger.error(`Failed to send invoice email to ${tenant.email}:`, error);
            throw error;
        }
    }
    async sendOverdueInvoiceEmail(tenant, invoice) {
        try {
            await this.mailerService.sendMail({
                to: tenant.email,
                subject: `URGENT: Overdue Invoice ${invoice.invoiceNumber} from FMC Facility Management`,
                template: 'invoice-overdue',
                context: {
                    tenantName: `${tenant.firstName} ${tenant.lastName}`,
                    invoiceNumber: invoice.invoiceNumber,
                    invoiceAmount: invoice.amount,
                    dueDate: invoice.dueDate,
                    daysOverdue: Math.floor((Date.now() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24)),
                    ticketId: invoice.ticketId,
                    currentYear: new Date().getFullYear(),
                },
            });
        }
        catch (error) {
            this.logger.error(`Failed to send overdue invoice email to ${tenant.email}:`, error);
            throw error;
        }
    }
    async sendReceiptEmail(tenant, invoice, receipt, pdfPath) {
        try {
            await this.mailerService.sendMail({
                to: tenant.email,
                subject: `Payment Receipt ${receipt.receiptNumber} for Invoice ${invoice.invoiceNumber}`,
                template: 'payment-receipt',
                context: {
                    tenantName: `${tenant.firstName} ${tenant.lastName}`,
                    receiptNumber: receipt.receiptNumber,
                    invoiceNumber: invoice.invoiceNumber,
                    paymentAmount: receipt.amount,
                    paymentMethod: receipt.paymentMethod,
                    transactionId: receipt.transactionId,
                    paymentDate: receipt.createdAt,
                    ticketId: invoice.ticketId,
                    currentYear: new Date().getFullYear(),
                },
                attachments: [
                    {
                        filename: `${receipt.receiptNumber}.pdf`,
                        path: pdfPath,
                    },
                ],
            });
        }
        catch (error) {
            this.logger.error(`Failed to send receipt email to ${tenant.email}:`, error);
            throw error;
        }
    }
    async sendNotification(notification) {
        console.log('Notification sent:', {
            type: notification.type,
            message: notification.message,
            recipients: notification.recipients.map(r => ({ id: r.id, email: r.email, role: r.role })),
            data: notification.data,
            timestamp: new Date().toISOString(),
        });
    }
};
exports.NotificationService = NotificationService;
exports.NotificationService = NotificationService = NotificationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository, typeof (_a = typeof mailer_1.MailerService !== "undefined" && mailer_1.MailerService) === "function" ? _a : Object])
], NotificationService);
//# sourceMappingURL=notification.service.js.map