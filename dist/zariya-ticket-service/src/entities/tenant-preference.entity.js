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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantPreference = exports.NotificationCategory = exports.NotificationType = void 0;
const typeorm_1 = require("typeorm");
const user_entity_1 = require("./user.entity");
var NotificationType;
(function (NotificationType) {
    NotificationType["EMAIL"] = "email";
    NotificationType["SMS"] = "sms";
    NotificationType["PUSH"] = "push";
    NotificationType["IN_APP"] = "in_app";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
var NotificationCategory;
(function (NotificationCategory) {
    NotificationCategory["INVOICE_GENERATED"] = "invoice_generated";
    NotificationCategory["INVOICE_OVERDUE"] = "invoice_overdue";
    NotificationCategory["PAYMENT_RECEIVED"] = "payment_received";
    NotificationCategory["TICKET_UPDATED"] = "ticket_updated";
    NotificationCategory["MAINTENANCE_SCHEDULED"] = "maintenance_scheduled";
    NotificationCategory["VENDOR_ASSIGNMENT"] = "vendor_assignment";
    NotificationCategory["VENDOR_STATUS_UPDATE"] = "vendor_status_update";
    NotificationCategory["VENDOR_COMPLETION"] = "vendor_completion";
    NotificationCategory["VENDOR_QUOTE_REQUEST"] = "vendor_quote_request";
})(NotificationCategory || (exports.NotificationCategory = NotificationCategory = {}));
let TenantPreference = class TenantPreference {
};
exports.TenantPreference = TenantPreference;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], TenantPreference.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'tenant_id' }),
    __metadata("design:type", String)
], TenantPreference.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    __metadata("design:type", user_entity_1.User)
], TenantPreference.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: NotificationCategory,
        name: 'notification_category'
    }),
    __metadata("design:type", String)
], TenantPreference.prototype, "notificationCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'simple-array',
        name: 'enabled_channels',
        default: ['email']
    }),
    __metadata("design:type", Array)
], TenantPreference.prototype, "enabledChannels", void 0);
__decorate([
    (0, typeorm_1.Column)({
        name: 'is_enabled',
        default: true
    }),
    __metadata("design:type", Boolean)
], TenantPreference.prototype, "isEnabled", void 0);
__decorate([
    (0, typeorm_1.Column)({
        name: 'email_frequency',
        type: 'varchar',
        default: 'immediate'
    }),
    __metadata("design:type", String)
], TenantPreference.prototype, "emailFrequency", void 0);
__decorate([
    (0, typeorm_1.Column)({
        name: 'language_preference',
        default: 'en'
    }),
    __metadata("design:type", String)
], TenantPreference.prototype, "languagePreference", void 0);
__decorate([
    (0, typeorm_1.Column)({
        name: 'timezone',
        default: 'UTC'
    }),
    __metadata("design:type", String)
], TenantPreference.prototype, "timezone", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], TenantPreference.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], TenantPreference.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'updated_by' }),
    __metadata("design:type", String)
], TenantPreference.prototype, "updatedBy", void 0);
exports.TenantPreference = TenantPreference = __decorate([
    (0, typeorm_1.Entity)('tenant_preferences')
], TenantPreference);
//# sourceMappingURL=tenant-preference.entity.js.map