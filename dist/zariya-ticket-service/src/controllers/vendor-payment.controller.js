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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorPaymentController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const vendor_payment_service_1 = require("../services/vendor-payment.service");
let VendorPaymentController = class VendorPaymentController {
    constructor(paymentService) {
        this.paymentService = paymentService;
    }
    async createPaymentIntent(request) {
        return await this.paymentService.createPaymentIntent(request);
    }
    async handleStripeWebhook(req, event) {
        const signature = req.headers['stripe-signature'];
        return await this.paymentService.handleWebhookEvent(event);
    }
    async getVendorInvoices(vendorId) {
        try {
            const invoices = await this.paymentService.getVendorInvoices(vendorId);
            return {
                success: true,
                data: invoices,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getVendorEarnings(vendorId, period = 'month') {
        try {
            const earnings = await this.paymentService.getVendorEarnings(vendorId, period);
            return {
                success: true,
                data: earnings,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getInvoicePaymentStatus(invoiceId) {
        try {
            const status = await this.paymentService.getInvoicePaymentStatus(invoiceId);
            return {
                success: true,
                data: status,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async processRefund(invoiceId, refundRequest) {
        return await this.paymentService.processRefund(invoiceId, refundRequest.amount, refundRequest.reason);
    }
    async getVendorDashboard(vendorId) {
        try {
            const [currentMonthEarnings, weekEarnings, yearEarnings, invoices] = await Promise.all([
                this.paymentService.getVendorEarnings(vendorId, 'month'),
                this.paymentService.getVendorEarnings(vendorId, 'week'),
                this.paymentService.getVendorEarnings(vendorId, 'year'),
                this.paymentService.getVendorInvoices(vendorId),
            ]);
            return {
                success: true,
                data: {
                    summary: currentMonthEarnings,
                    recentInvoices: invoices.slice(0, 10),
                    earningsByPeriod: {
                        week: weekEarnings,
                        month: currentMonthEarnings,
                        year: yearEarnings,
                    },
                },
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getPaymentSummary() {
        try {
            return {
                success: true,
                data: {
                    totalRevenue: 0,
                    totalProcessingFees: 0,
                    totalInvoices: 0,
                    paidInvoices: 0,
                    pendingInvoices: 0,
                    overdueInvoices: 0,
                    averageProcessingTime: 0,
                    refundRate: 0,
                },
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getOverdueInvoices(limit = '50') {
        try {
            return {
                success: true,
                data: [],
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getRevenueAnalytics(period = 'month', groupBy = 'day') {
        try {
            return {
                success: true,
                data: {
                    period,
                    groupBy,
                    revenue: [],
                    totalRevenue: 0,
                    growthRate: 0,
                },
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
};
exports.VendorPaymentController = VendorPaymentController;
__decorate([
    (0, common_1.Post)('create-payment-intent'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Create payment intent for completed assignment' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                assignmentId: { type: 'string', example: 'assignment-uuid-123' },
                amount: { type: 'number', example: 150.00 },
                currency: { type: 'string', example: 'USD' },
                description: { type: 'string', example: 'Payment for plumbing repair' },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Payment intent created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid payment request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Assignment not found' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "createPaymentIntent", null);
__decorate([
    (0, common_1.Post)('webhook/stripe'),
    (0, swagger_1.ApiOperation)({ summary: 'Handle Stripe webhook events' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Webhook event processed successfully' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "handleStripeWebhook", null);
__decorate([
    (0, common_1.Get)('invoices/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get invoices for a specific vendor' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Invoices retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor not found' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getVendorInvoices", null);
__decorate([
    (0, common_1.Get)('earnings/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor earnings summary' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Earnings summary retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getVendorEarnings", null);
__decorate([
    (0, common_1.Get)('invoice/:invoiceId/status'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get payment status for a specific invoice' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Payment status retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Invoice not found' }),
    __param(0, (0, common_1.Param)('invoiceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getInvoicePaymentStatus", null);
__decorate([
    (0, common_1.Post)('invoice/:invoiceId/refund'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Process refund for a paid invoice' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                amount: { type: 'number', example: 50.00 },
                reason: { type: 'string', example: 'Customer requested partial refund' },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Refund processed successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid refund request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Invoice not found' }),
    __param(0, (0, common_1.Param)('invoiceId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "processRefund", null);
__decorate([
    (0, common_1.Get)('dashboard/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor payment dashboard data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Dashboard data retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getVendorDashboard", null);
__decorate([
    (0, common_1.Get)('admin/summary'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get payment system summary (admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Payment summary retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getPaymentSummary", null);
__decorate([
    (0, common_1.Get)('admin/overdue'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get overdue invoices (admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Overdue invoices retrieved successfully' }),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getOverdueInvoices", null);
__decorate([
    (0, common_1.Get)('analytics/revenue'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get revenue analytics (admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Revenue analytics retrieved successfully' }),
    __param(0, (0, common_1.Query)('period')),
    __param(1, (0, common_1.Query)('groupBy')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], VendorPaymentController.prototype, "getRevenueAnalytics", null);
exports.VendorPaymentController = VendorPaymentController = __decorate([
    (0, swagger_1.ApiTags)('vendor-payments'),
    (0, common_1.Controller)('api/vendor-payments'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [vendor_payment_service_1.VendorPaymentService])
], VendorPaymentController);
//# sourceMappingURL=vendor-payment.controller.js.map