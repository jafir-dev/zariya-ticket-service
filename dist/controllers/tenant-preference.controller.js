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
var _a, _b, _c, _d, _e, _f, _g;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantPreferenceController = void 0;
const common_1 = require("@nestjs/common");
const tenant_preference_service_1 = require("../services/tenant-preference.service");
const roles_decorator_1 = require("../decorators/roles.decorator");
const roles_guard_1 = require("../guards/roles.guard");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
let TenantPreferenceController = class TenantPreferenceController {
    constructor(tenantPreferenceService) {
        this.tenantPreferenceService = tenantPreferenceService;
    }
    async getPreferences(req) {
        return await this.tenantPreferenceService.getTenantPreferences(req.user.userId);
    }
    async getNotificationSummary(req) {
        return await this.tenantPreferenceService.getTenantNotificationSummary(req.user.userId);
    }
    async getPreferenceByCategory(category, req) {
        return await this.tenantPreferenceService.getPreferenceForCategory(req.user.userId, category);
    }
    async enableNotificationCategory(category, req) {
        await this.tenantPreferenceService.enableNotificationCategory(req.user.userId, category);
    }
    async disableNotificationCategory(category, req) {
        await this.tenantPreferenceService.disableNotificationCategory(req.user.userId, category);
    }
    async updatePreference(category, updates, req) {
        return await this.tenantPreferenceService.updatePreference(req.user.userId, category, updates);
    }
    async batchUpdatePreferences(preferences, req) {
        return await this.tenantPreferenceService.batchUpdatePreferences(req.user.userId, preferences);
    }
    async createDefaultPreferences(req) {
        return await this.tenantPreferenceService.createDefaultPreferences(req.user.userId);
    }
    async shouldSendNotification(category, channel, req) {
        const shouldSend = await this.tenantPreferenceService.shouldSendNotification(req.user.userId, category, channel);
        return { shouldSend };
    }
    async getEnabledChannels(category, req) {
        const channels = await this.tenantPreferenceService.getEnabledChannels(req.user.userId, category);
        return { channels };
    }
};
exports.TenantPreferenceController = TenantPreferenceController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "getPreferences", null);
__decorate([
    (0, common_1.Get)('summary'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "getNotificationSummary", null);
__decorate([
    (0, common_1.Get)('category/:category'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_a = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _a : Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "getPreferenceByCategory", null);
__decorate([
    (0, common_1.Post)('category/:category/enable'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_b = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _b : Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "enableNotificationCategory", null);
__decorate([
    (0, common_1.Post)('category/:category/disable'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_c = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _c : Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "disableNotificationCategory", null);
__decorate([
    (0, common_1.Put)('category/:category'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_d = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _d : Object, Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "updatePreference", null);
__decorate([
    (0, common_1.Post)('batch'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "batchUpdatePreferences", null);
__decorate([
    (0, common_1.Post)('defaults'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "createDefaultPreferences", null);
__decorate([
    (0, common_1.Get)('check/:category/:channel'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Param)('channel')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_e = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _e : Object, typeof (_f = typeof tenant_preference_service_1.NotificationType !== "undefined" && tenant_preference_service_1.NotificationType) === "function" ? _f : Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "shouldSendNotification", null);
__decorate([
    (0, common_1.Get)('channels/:category'),
    __param(0, (0, common_1.Param)('category')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_g = typeof tenant_preference_service_1.NotificationCategory !== "undefined" && tenant_preference_service_1.NotificationCategory) === "function" ? _g : Object, Object]),
    __metadata("design:returntype", Promise)
], TenantPreferenceController.prototype, "getEnabledChannels", null);
exports.TenantPreferenceController = TenantPreferenceController = __decorate([
    (0, common_1.Controller)('tenant/preferences'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('TENANT'),
    __metadata("design:paramtypes", [tenant_preference_service_1.TenantPreferenceService])
], TenantPreferenceController);
//# sourceMappingURL=tenant-preference.controller.js.map