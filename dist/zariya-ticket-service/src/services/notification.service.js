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
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
let NotificationService = NotificationService_1 = class NotificationService {
    constructor(userRepository, ticketRepository) {
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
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
            message: `Materials ready for ticket #${ticket.id}: ${materialRequest.title}`,
            recipients,
            data: {
                materialName: materialRequest.title,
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
            message: `Material request status updated from ${oldStatus} to ${materialRequest.status} for ${materialRequest.title}`,
            recipients,
            data: {
                materialName: materialRequest.title,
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
            message: `New material request created for ticket #${ticket.id}: ${materialRequest.title}`,
            recipients,
            data: {
                materialName: materialRequest.title,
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
        this.logger.log(`Email would be sent to ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        return;
        try {
        }
        catch (error) {
            this.logger.error(`Failed to send invoice email to ${tenant.email}:`, error);
            throw error;
        }
    }
    async sendOverdueInvoiceEmail(tenant, invoice) {
        this.logger.log(`Overdue invoice email would be sent to ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        return;
    }
    async sendReceiptEmail(tenant, invoice, receipt, pdfPath) {
        this.logger.log(`Receipt email would be sent to ${tenant.email} for receipt ${receipt.receiptNumber}`);
        return;
    }
    async sendVendorAssignmentNotification(assignment, vendor, ticket, supervisor) {
        try {
            const notification = {
                type: 'VENDOR_ASSIGNMENT',
                ticketId: ticket.id,
                message: `New ticket assignment from ${supervisor.firstName} ${supervisor.lastName}: ${ticket.title}`,
                recipients: [vendor],
                data: {
                    vendorName: `${vendor.firstName} ${vendor.lastName}`,
                    vendorId: vendor.id,
                    supervisorId: supervisor.id,
                    assignmentId: assignment.id,
                    expectedCompletionDate: assignment.expectedCompletionDate,
                    quotedPrice: assignment.quotedPrice,
                },
            };
            await this.sendVendorAssignmentEmail(vendor, assignment, ticket, supervisor);
            await this.sendNotification(notification);
            this.logger.log(`Vendor assignment notification sent to ${vendor.email} for ticket ${ticket.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor assignment notification for ticket ${ticket.id}:`, error);
            throw error;
        }
    }
    async sendVendorStatusUpdateNotification(assignment, vendor, ticket, oldStatus, newStatus) {
        try {
            const recipients = [];
            if (ticket.supervisor) {
                recipients.push(ticket.supervisor);
            }
            if (ticket.creator && ticket.creator.id !== ticket.supervisor?.id) {
                recipients.push(ticket.creator);
            }
            const notification = {
                type: 'VENDOR_STATUS_UPDATE',
                ticketId: ticket.id,
                message: `Vendor ${vendor.firstName} ${vendor.lastName} updated ticket status from ${oldStatus} to ${newStatus}`,
                recipients,
                data: {
                    vendorName: `${vendor.firstName} ${vendor.lastName}`,
                    vendorId: vendor.id,
                    supervisorId: ticket.supervisor?.id,
                    assignmentId: assignment.id,
                },
            };
            await this.sendNotification(notification);
            this.logger.log(`Vendor status update notification sent for ticket ${ticket.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor status update notification for ticket ${ticket.id}:`, error);
            throw error;
        }
    }
    async sendVendorCompletionNotification(assignment, vendor, ticket, completionNotes) {
        try {
            const recipients = [];
            if (ticket.supervisor) {
                recipients.push(ticket.supervisor);
            }
            if (ticket.creator) {
                recipients.push(ticket.creator);
            }
            const notification = {
                type: 'VENDOR_COMPLETION',
                ticketId: ticket.id,
                message: `Vendor ${vendor.firstName} ${vendor.lastName} completed ticket ${ticket.title}`,
                recipients,
                data: {
                    vendorName: `${vendor.firstName} ${vendor.lastName}`,
                    vendorId: vendor.id,
                    supervisorId: ticket.supervisor?.id,
                    assignmentId: assignment.id,
                    completionNotes,
                },
            };
            await this.sendVendorCompletionEmail(vendor, assignment, ticket, completionNotes);
            await this.sendNotification(notification);
            this.logger.log(`Vendor completion notification sent for ticket ${ticket.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor completion notification for ticket ${ticket.id}:`, error);
            throw error;
        }
    }
    async sendVendorQuoteRequestNotification(ticket, vendor, supervisor, specialization, serviceArea) {
        try {
            const notification = {
                type: 'VENDOR_QUOTE_REQUEST',
                ticketId: ticket.id,
                message: `Quote request from ${supervisor.firstName} ${supervisor.lastName} for ${specialization} services in ${serviceArea}`,
                recipients: [vendor],
                data: {
                    vendorName: `${vendor.firstName} ${vendor.lastName}`,
                    vendorId: vendor.id,
                    supervisorId: supervisor.id,
                    specialization,
                    serviceArea,
                },
            };
            await this.sendVendorQuoteRequestEmail(vendor, ticket, supervisor, specialization, serviceArea);
            await this.sendNotification(notification);
            this.logger.log(`Vendor quote request notification sent to ${vendor.email} for ticket ${ticket.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor quote request notification for ticket ${ticket.id}:`, error);
            throw error;
        }
    }
    async sendVendorAssignmentEmail(vendor, assignment, ticket, supervisor) {
        this.logger.log(`Vendor assignment email would be sent to ${vendor.email} for ticket ${ticket.title}`);
        return;
    }
    async sendVendorCompletionEmail(vendor, assignment, ticket, completionNotes) {
        this.logger.log(`Vendor completion email would be sent for ticket ${ticket.title}`);
        return;
    }
    async sendVendorQuoteRequestEmail(vendor, ticket, supervisor, specialization, serviceArea) {
        this.logger.log(`Quote request email would be sent to ${vendor.email} for ${specialization} services`);
        return;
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
        typeorm_2.Repository])
], NotificationService);
//# sourceMappingURL=notification.service.js.map