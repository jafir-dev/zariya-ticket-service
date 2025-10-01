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
var VendorPaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorPaymentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const assignment_entity_1 = require("../entities/assignment.entity");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
const invoice_entity_1 = require("../entities/invoice.entity");
const assignment_entity_2 = require("../entities/assignment.entity");
const schedule_1 = require("@nestjs/schedule");
let VendorPaymentService = VendorPaymentService_1 = class VendorPaymentService {
    constructor(assignmentRepository, vendorRepository, invoiceRepository) {
        this.assignmentRepository = assignmentRepository;
        this.vendorRepository = vendorRepository;
        this.invoiceRepository = invoiceRepository;
        this.logger = new common_1.Logger(VendorPaymentService_1.name);
        this.supportedCurrencies = ['USD', 'EUR', 'GBP', 'CAD'];
        this.processingFee = 0.029;
        this.fixedFee = 0.30;
    }
    async createPaymentIntent(request) {
        try {
            if (!this.validatePaymentRequest(request)) {
                return {
                    success: false,
                    error: 'INVALID_REQUEST',
                    message: 'Invalid payment request data',
                };
            }
            const assignment = await this.assignmentRepository.findOne({
                where: { id: request.assignmentId },
                relations: ['vendor', 'ticket'],
            });
            if (!assignment) {
                return {
                    success: false,
                    error: 'ASSIGNMENT_NOT_FOUND',
                    message: 'Assignment not found',
                };
            }
            if (assignment.status !== assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED) {
                return {
                    success: false,
                    error: 'ASSIGNMENT_NOT_COMPLETED',
                    message: 'Assignment must be completed before payment can be processed',
                };
            }
            const existingInvoice = await this.invoiceRepository.findOne({
                where: { ticketId: assignment.ticketId },
            });
            if (existingInvoice && existingInvoice.status === invoice_entity_1.InvoiceStatus.PAID) {
                return {
                    success: false,
                    error: 'PAYMENT_ALREADY_PROCESSED',
                    message: 'Payment has already been processed for this ticket',
                };
            }
            const processingFee = (request.amount * this.processingFee) + this.fixedFee;
            const totalAmount = request.amount + processingFee;
            const invoice = await this.createInvoice(assignment, request, totalAmount);
            const paymentResult = await this.createStripePaymentIntent({
                amount: Math.round(totalAmount * 100),
                currency: request.currency.toLowerCase(),
                description: request.description,
                metadata: {
                    invoiceId: invoice.id,
                    assignmentId: request.assignmentId,
                    vendorId: assignment.vendorId,
                    tenantId: assignment.ticket.creatorId,
                },
            });
            if (paymentResult.success) {
                await this.invoiceRepository.update(invoice.id, {
                    status: invoice_entity_1.InvoiceStatus.SENT,
                    sentAt: new Date(),
                });
                this.logger.log(`Payment intent created for assignment ${request.assignmentId}`);
                return paymentResult;
            }
            else {
                await this.invoiceRepository.delete(invoice.id);
                return paymentResult;
            }
        }
        catch (error) {
            this.logger.error('Failed to create payment intent:', error);
            return {
                success: false,
                error: 'PAYMENT_PROCESSING_ERROR',
                message: 'Failed to process payment request',
            };
        }
    }
    validatePaymentRequest(request) {
        return (request.assignmentId &&
            request.amount > 0 &&
            this.supportedCurrencies.includes(request.currency.toUpperCase()) &&
            request.description &&
            request.description.length > 0);
    }
    async createInvoice(assignment, request, totalAmount) {
        const invoiceNumber = await this.generateInvoiceNumber();
        const invoice = this.invoiceRepository.create({
            invoiceNumber,
            ticketId: assignment.ticketId,
            quoteId: 'VENDOR_DIRECT',
            tenantId: assignment.ticket.creatorId,
            supervisorId: assignment.supervisorId,
            amount: request.amount,
            status: invoice_entity_1.InvoiceStatus.GENERATED,
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            notes: request.description,
            generatedAt: new Date(),
        });
        return await this.invoiceRepository.save(invoice);
    }
    async generateInvoiceNumber() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const count = await this.invoiceRepository.count({
            where: {
                createdAt: new Date(year, date.getMonth(), 1),
            },
        });
        return `INV-${year}${month}-${String(count + 1).padStart(4, '0')}`;
    }
    async createStripePaymentIntent(paymentData) {
        try {
            await new Promise(resolve => setTimeout(resolve, 100));
            const paymentIntentId = `pi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const clientSecret = `pi_${Date.now()}_secret_${Math.random().toString(36).substr(2, 9)}`;
            this.logger.debug(`Mock Stripe payment intent created: ${paymentIntentId}`);
            return {
                success: true,
                paymentId: paymentIntentId,
                status: 'requires_payment_method',
                clientSecret,
                message: 'Payment intent created successfully',
            };
        }
        catch (error) {
            this.logger.error('Stripe payment intent creation failed:', error);
            return {
                success: false,
                error: 'STRIPE_ERROR',
                message: 'Failed to create payment intent with Stripe',
            };
        }
    }
    async handleWebhookEvent(event) {
        try {
            const eventType = event.type;
            const data = event.data.object;
            switch (eventType) {
                case 'payment_intent.succeeded':
                    await this.handlePaymentSuccess(data);
                    break;
                case 'payment_intent.payment_failed':
                    await this.handlePaymentFailure(data);
                    break;
                case 'invoice.payment_succeeded':
                    await this.handleInvoicePaymentSuccess(data);
                    break;
                case 'invoice.payment_failed':
                    await this.handleInvoicePaymentFailure(data);
                    break;
                default:
                    this.logger.debug(`Unhandled webhook event type: ${eventType}`);
            }
            return { success: true, message: 'Webhook event processed successfully' };
        }
        catch (error) {
            this.logger.error('Failed to handle webhook event:', error);
            return { success: false, message: 'Failed to process webhook event' };
        }
    }
    async handlePaymentSuccess(paymentIntent) {
        const invoiceId = paymentIntent.metadata?.invoiceId;
        if (!invoiceId)
            return;
        await this.invoiceRepository.update(invoiceId, {
            status: invoice_entity_1.InvoiceStatus.PAID,
            paidAt: new Date(),
        });
        await this.scheduleVendorPayout(invoiceId);
        this.logger.log(`Payment succeeded for invoice ${invoiceId}`);
    }
    async handlePaymentFailure(paymentIntent) {
        const invoiceId = paymentIntent.metadata?.invoiceId;
        if (!invoiceId)
            return;
        await this.invoiceRepository.update(invoiceId, {
            status: invoice_entity_1.InvoiceStatus.GENERATED,
        });
        this.logger.warn(`Payment failed for invoice ${invoiceId}`);
    }
    async handleInvoicePaymentSuccess(invoice) {
        this.logger.log(`Invoice payment succeeded for invoice ${invoice.id}`);
    }
    async handleInvoicePaymentFailure(invoice) {
        this.logger.warn(`Invoice payment failed for invoice ${invoice.id}`);
    }
    async scheduleVendorPayout(invoiceId) {
        const invoice = await this.invoiceRepository.findOne({
            where: { id: invoiceId },
            relations: ['vendor'],
        });
        if (!invoice)
            return;
        const processingFee = invoice.metadata?.processingFee || 0;
        const payoutAmount = invoice.amount;
        const payout = {
            id: `payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            vendorId: invoice.vendorId,
            amount: payoutAmount,
            currency: invoice.currency,
            status: 'PENDING',
            assignmentIds: [invoice.assignmentId],
            description: `Payout for invoice ${invoice.invoiceNumber}`,
            scheduledFor: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        this.logger.log(`Payout scheduled for vendor ${invoice.vendorId}, amount: ${payoutAmount}`);
    }
    async getVendorInvoices(vendorId) {
        const assignments = await this.assignmentRepository.find({
            where: { vendorId, assignmentType: 'VENDOR' },
        });
        const ticketIds = assignments.map(a => a.ticketId);
        const invoices = await this.invoiceRepository.find({
            where: { ticketId: ticketIds },
            order: { createdAt: 'DESC' },
        });
        return invoices.map(invoice => ({
            id: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            ticketId: invoice.ticketId,
            quoteId: invoice.quoteId,
            vendorId: vendorId,
            tenantId: invoice.tenantId,
            supervisorId: invoice.supervisorId,
            amount: invoice.amount,
            status: invoice.status,
            pdfUrl: invoice.pdfUrl,
            generatedAt: invoice.generatedAt,
            sentAt: invoice.sentAt,
            paidAt: invoice.paidAt,
            dueDate: invoice.dueDate,
            notes: invoice.notes,
            createdAt: invoice.createdAt,
            updatedAt: invoice.updatedAt,
        }));
    }
    async getVendorEarnings(vendorId, period = 'month') {
        const now = new Date();
        let startDate;
        switch (period) {
            case 'week':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'year':
                startDate = new Date(now.getFullYear(), 0, 1);
                break;
        }
        const assignments = await this.assignmentRepository.find({
            where: { vendorId, assignmentType: 'VENDOR' },
        });
        const ticketIds = assignments.map(a => a.ticketId);
        const invoices = await this.invoiceRepository.find({
            where: {
                ticketId: ticketIds,
                createdAt: startDate,
            },
        });
        const totalEarnings = invoices
            .filter(inv => inv.status === invoice_entity_1.InvoiceStatus.PAID)
            .reduce((sum, inv) => sum + inv.amount, 0);
        const completedAssignments = invoices.length;
        const averagePerAssignment = completedAssignments > 0 ? totalEarnings / completedAssignments : 0;
        const pendingPayments = invoices
            .filter(inv => inv.status === invoice_entity_1.InvoiceStatus.SENT || inv.status === invoice_entity_1.InvoiceStatus.GENERATED)
            .reduce((sum, inv) => sum + inv.amount, 0);
        const paidPayments = totalEarnings;
        return {
            totalEarnings,
            completedAssignments,
            averagePerAssignment,
            pendingPayments,
            paidPayments,
        };
    }
    async getInvoicePaymentStatus(invoiceId) {
        const invoice = await this.invoiceRepository.findOne({
            where: { id: invoiceId },
        });
        if (!invoice) {
            throw new Error('Invoice not found');
        }
        if (invoice.status === invoice_entity_1.InvoiceStatus.PAID) {
            return {
                status: 'PAID',
                paidAt: invoice.paidAt,
            };
        }
        else if (invoice.status === invoice_entity_1.InvoiceStatus.SENT || invoice.status === invoice_entity_1.InvoiceStatus.GENERATED) {
            return {
                status: 'PENDING',
                nextPaymentAttempt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            };
        }
        else {
            return {
                status: invoice.status,
            };
        }
    }
    async processRefund(invoiceId, amount, reason) {
        try {
            const invoice = await this.invoiceRepository.findOne({
                where: { id: invoiceId },
                relations: ['vendor', 'assignment'],
            });
            if (!invoice) {
                return {
                    success: false,
                    error: 'INVOICE_NOT_FOUND',
                    message: 'Invoice not found',
                };
            }
            if (invoice.status !== invoice_entity_1.InvoiceStatus.PAID) {
                return {
                    success: false,
                    error: 'INVOICE_NOT_PAID',
                    message: 'Invoice must be paid before refund can be processed',
                };
            }
            const refundAmount = amount || invoice.amount;
            if (refundAmount > invoice.amount) {
                return {
                    success: false,
                    error: 'INVALID_AMOUNT',
                    message: 'Refund amount cannot exceed invoice amount',
                };
            }
            const refundResult = await this.processStripeRefund({
                paymentIntentId: invoice.paymentId,
                amount: Math.round(refundAmount * 100),
                reason: reason || 'requested_by_customer',
            });
            if (refundResult.success) {
                await this.invoiceRepository.update(invoiceId, {
                    status: invoice_entity_1.InvoiceStatus.CANCELLED,
                    notes: `${invoice.notes || ''}\n\nREFUND PROCESSED: Amount: $${refundAmount}, Reason: ${reason || 'Not specified'}, Refund ID: ${refundResult.refundId}, Date: ${new Date().toISOString()}`,
                });
                this.logger.log(`Refund processed for invoice ${invoiceId}, amount: ${refundAmount}`);
                return refundResult;
            }
            else {
                return refundResult;
            }
        }
        catch (error) {
            this.logger.error('Failed to process refund:', error);
            return {
                success: false,
                error: 'REFUND_PROCESSING_ERROR',
                message: 'Failed to process refund',
            };
        }
    }
    async processStripeRefund(refundData) {
        try {
            await new Promise(resolve => setTimeout(resolve, 100));
            const refundId = `re_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            return {
                success: true,
                paymentId: refundId,
                status: 'processed',
                message: 'Refund processed successfully',
            };
        }
        catch (error) {
            this.logger.error('Stripe refund processing failed:', error);
            return {
                success: false,
                error: 'STRIPE_REFUND_ERROR',
                message: 'Failed to process refund with Stripe',
            };
        }
    }
    async processPendingPayouts() {
        try {
            this.logger.log('Processing pending payouts...');
            const pendingPayouts = [];
            for (const payout of pendingPayouts) {
                await this.processPayout(payout);
            }
            this.logger.log(`Processed ${pendingPayouts.length} pending payouts`);
        }
        catch (error) {
            this.logger.error('Failed to process pending payouts:', error);
        }
    }
    async processPayout(payout) {
        try {
            await new Promise(resolve => setTimeout(resolve, 100));
            this.logger.log(`Payout processed for vendor ${payout.vendorId}, amount: ${payout.amount}`);
        }
        catch (error) {
            this.logger.error(`Failed to process payout ${payout.id}:`, error);
        }
    }
    async checkOverdueInvoices() {
        try {
            const overdueDate = new Date();
            overdueDate.setDate(overdueDate.getDate() - 30);
            const overdueInvoices = await this.invoiceRepository.find({
                where: {
                    status: invoice_entity_1.InvoiceStatus.SENT,
                    dueDate: overdueDate,
                },
            });
            for (const invoice of overdueInvoices) {
                await this.invoiceRepository.update(invoice.id, {
                    status: invoice_entity_1.InvoiceStatus.OVERDUE,
                });
                await this.sendOverdueNotification(invoice);
                this.logger.warn(`Invoice ${invoice.invoiceNumber} marked as overdue`);
            }
        }
        catch (error) {
            this.logger.error('Failed to check overdue invoices:', error);
        }
    }
    async sendOverdueNotification(invoice) {
        this.logger.log(`Sending overdue notification for invoice ${invoice.invoiceNumber}`);
    }
};
exports.VendorPaymentService = VendorPaymentService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPaymentService.prototype, "processPendingPayouts", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_2AM),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPaymentService.prototype, "checkOverdueInvoices", null);
exports.VendorPaymentService = VendorPaymentService = VendorPaymentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(1, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __param(2, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], VendorPaymentService);
//# sourceMappingURL=vendor-payment.service.js.map