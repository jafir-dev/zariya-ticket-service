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
var EnhancedNotificationService_1;
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnhancedNotificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../entities/user.entity");
const notification_service_1 = require("./notification.service");
const tenant_preference_service_1 = require("./tenant-preference.service");
const user_service_1 = require("../../../../zariya-user-service/src/services/user.service");
let EnhancedNotificationService = EnhancedNotificationService_1 = class EnhancedNotificationService {
    constructor(notificationService, tenantPreferenceService, userService, userRepository) {
        this.notificationService = notificationService;
        this.tenantPreferenceService = tenantPreferenceService;
        this.userService = userService;
        this.userRepository = userRepository;
        this.logger = new common_1.Logger(EnhancedNotificationService_1.name);
    }
    async sendInvoiceNotificationWithPreferences(invoice, pdfPath) {
        try {
            const tenant = await this.getUserById(invoice.tenantId);
            if (!tenant) {
                this.logger.error(`Tenant not found for invoice ${invoice.invoiceNumber}`);
                return;
            }
            const shouldSend = await this.tenantPreferenceService.shouldSendNotification(invoice.tenantId, tenant_preference_service_1.NotificationCategory.INVOICE_GENERATED, tenant_preference_service_1.NotificationType.EMAIL);
            if (!shouldSend) {
                this.logger.log(`Invoice notifications disabled for tenant ${invoice.tenantId}`);
                return;
            }
            await this.notificationService.sendInvoiceNotification(invoice, tenant, pdfPath);
            this.logger.log(`Invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send invoice notification for invoice ${invoice.invoiceNumber}:`, error);
        }
    }
    async sendOverdueInvoiceNotificationWithPreferences(invoice) {
        try {
            const tenant = await this.getUserById(invoice.tenantId);
            if (!tenant) {
                this.logger.error(`Tenant not found for invoice ${invoice.invoiceNumber}`);
                return;
            }
            const shouldSend = await this.tenantPreferenceService.shouldSendNotification(invoice.tenantId, tenant_preference_service_1.NotificationCategory.INVOICE_OVERDUE, tenant_preference_service_1.NotificationType.EMAIL);
            if (!shouldSend) {
                this.logger.log(`Overdue invoice notifications disabled for tenant ${invoice.tenantId}`);
                return;
            }
            await this.notificationService.sendOverdueInvoiceNotification(invoice, tenant);
            this.logger.log(`Overdue invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send overdue invoice notification for invoice ${invoice.invoiceNumber}:`, error);
        }
    }
    async sendPaymentReceiptNotificationWithPreferences(receipt, invoice, pdfPath) {
        try {
            const tenant = await this.getUserById(invoice.tenantId);
            if (!tenant) {
                this.logger.error(`Tenant not found for receipt ${receipt.receiptNumber}`);
                return;
            }
            const shouldSend = await this.tenantPreferenceService.shouldSendNotification(invoice.tenantId, tenant_preference_service_1.NotificationCategory.PAYMENT_RECEIVED, tenant_preference_service_1.NotificationType.EMAIL);
            if (!shouldSend) {
                this.logger.log(`Payment receipt notifications disabled for tenant ${invoice.tenantId}`);
                return;
            }
            await this.notificationService.sendPaymentReceiptNotification(receipt, invoice, tenant, pdfPath);
            this.logger.log(`Payment receipt notification sent to tenant ${tenant.email} for receipt ${receipt.receiptNumber}`);
        }
        catch (error) {
            this.logger.error(`Failed to send payment receipt notification for receipt ${receipt.receiptNumber}:`, error);
        }
    }
    async setupDefaultPreferencesForNewTenant(tenantId) {
        try {
            await this.tenantPreferenceService.createDefaultPreferences(tenantId);
            this.logger.log(`Default notification preferences set up for new tenant ${tenantId}`);
        }
        catch (error) {
            this.logger.error(`Failed to set up default preferences for tenant ${tenantId}:`, error);
        }
    }
    async sendBulkInvoiceNotifications(invoices) {
        const results = {
            success: 0,
            failed: 0,
            errors: [],
        };
        for (const { invoice, pdfPath } of invoices) {
            try {
                await this.sendInvoiceNotificationWithPreferences(invoice, pdfPath);
                results.success++;
            }
            catch (error) {
                results.failed++;
                results.errors.push({
                    invoiceNumber: invoice.invoiceNumber,
                    error: error.message,
                });
            }
        }
        this.logger.log(`Bulk invoice notifications completed: ${results.success} successful, ${results.failed} failed`);
        return results;
    }
    async sendBulkOverdueNotifications(invoices) {
        const results = {
            success: 0,
            failed: 0,
            errors: [],
        };
        for (const invoice of invoices) {
            try {
                await this.sendOverdueInvoiceNotificationWithPreferences(invoice);
                results.success++;
            }
            catch (error) {
                results.failed++;
                results.errors.push({
                    invoiceNumber: invoice.invoiceNumber,
                    error: error.message,
                });
            }
        }
        this.logger.log(`Bulk overdue notifications completed: ${results.success} successful, ${results.failed} failed`);
        return results;
    }
    async getUserById(userId) {
        try {
            const user = await this.userService.getUserProfile(userId);
            if (user) {
                return user;
            }
            return await this.userRepository.findOne({ where: { id: userId } });
        }
        catch (error) {
            this.logger.error(`Failed to get user ${userId}:`, error);
            return null;
        }
    }
    async getTenantNotificationSummary(tenantId) {
        try {
            const preferences = await this.tenantPreferenceService.getTenantPreferences(tenantId);
            const enabledCategories = [];
            const disabledCategories = [];
            for (const pref of preferences) {
                if (pref.isEnabled) {
                    enabledCategories.push(pref.notificationCategory);
                }
                else {
                    disabledCategories.push(pref.notificationCategory);
                }
            }
            return {
                enabledCategories,
                disabledCategories,
                preferences,
            };
        }
        catch (error) {
            this.logger.error(`Failed to get notification summary for tenant ${tenantId}:`, error);
            throw error;
        }
    }
};
exports.EnhancedNotificationService = EnhancedNotificationService;
exports.EnhancedNotificationService = EnhancedNotificationService = EnhancedNotificationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [notification_service_1.NotificationService,
        tenant_preference_service_1.TenantPreferenceService, typeof (_a = typeof user_service_1.UserService !== "undefined" && user_service_1.UserService) === "function" ? _a : Object, typeorm_2.Repository])
], EnhancedNotificationService);
//# sourceMappingURL=enhanced-notification.service.js.map