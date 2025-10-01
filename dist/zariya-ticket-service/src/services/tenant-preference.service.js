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
var TenantPreferenceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantPreferenceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const tenant_preference_entity_1 = require("../entities/tenant-preference.entity");
const user_entity_1 = require("../entities/user.entity");
let TenantPreferenceService = TenantPreferenceService_1 = class TenantPreferenceService {
    constructor(preferenceRepository, userRepository) {
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.logger = new common_1.Logger(TenantPreferenceService_1.name);
    }
    async getTenantPreferences(tenantId) {
        try {
            return await this.preferenceRepository.find({
                where: { tenantId, isEnabled: true },
            });
        }
        catch (error) {
            this.logger.error(`Failed to get preferences for tenant ${tenantId}:`, error);
            throw error;
        }
    }
    async getPreferenceForCategory(tenantId, category) {
        try {
            return await this.preferenceRepository.findOne({
                where: {
                    tenantId,
                    notificationCategory: category,
                    isEnabled: true,
                },
            });
        }
        catch (error) {
            this.logger.error(`Failed to get preference for tenant ${tenantId}, category ${category}:`, error);
            throw error;
        }
    }
    async createDefaultPreferences(tenantId) {
        try {
            const preferences = [];
            const invoiceCategories = [
                tenant_preference_entity_1.NotificationCategory.INVOICE_GENERATED,
                tenant_preference_entity_1.NotificationCategory.INVOICE_OVERDUE,
                tenant_preference_entity_1.NotificationCategory.PAYMENT_RECEIVED,
            ];
            for (const category of invoiceCategories) {
                const preference = this.preferenceRepository.create({
                    tenantId,
                    notificationCategory: category,
                    enabledChannels: [tenant_preference_entity_1.NotificationType.EMAIL],
                    isEnabled: true,
                    emailFrequency: 'immediate',
                    languagePreference: 'en',
                    timezone: 'UTC',
                    updatedBy: 'system',
                });
                const savedPreference = await this.preferenceRepository.save(preference);
                preferences.push(savedPreference);
            }
            this.logger.log(`Created default preferences for tenant ${tenantId}`);
            return preferences;
        }
        catch (error) {
            this.logger.error(`Failed to create default preferences for tenant ${tenantId}:`, error);
            throw error;
        }
    }
    async updatePreference(tenantId, category, updates) {
        try {
            let preference = await this.getPreferenceForCategory(tenantId, category);
            if (!preference) {
                preference = this.preferenceRepository.create({
                    tenantId,
                    notificationCategory: category,
                    ...updates,
                    updatedBy: 'tenant',
                });
            }
            else {
                Object.assign(preference, updates);
                preference.updatedBy = 'tenant';
            }
            const savedPreference = await this.preferenceRepository.save(preference);
            this.logger.log(`Updated preference for tenant ${tenantId}, category ${category}`);
            return savedPreference;
        }
        catch (error) {
            this.logger.error(`Failed to update preference for tenant ${tenantId}, category ${category}:`, error);
            throw error;
        }
    }
    async shouldSendNotification(tenantId, category, channel) {
        try {
            const preference = await this.getPreferenceForCategory(tenantId, category);
            if (!preference) {
                return channel === tenant_preference_entity_1.NotificationType.EMAIL;
            }
            return preference.isEnabled && preference.enabledChannels.includes(channel);
        }
        catch (error) {
            this.logger.error(`Failed to check notification preference for tenant ${tenantId}:`, error);
            return true;
        }
    }
    async getEnabledChannels(tenantId, category) {
        try {
            const preference = await this.getPreferenceForCategory(tenantId, category);
            if (!preference) {
                return [tenant_preference_entity_1.NotificationType.EMAIL];
            }
            return preference.enabledChannels;
        }
        catch (error) {
            this.logger.error(`Failed to get enabled channels for tenant ${tenantId}:`, error);
            return [tenant_preference_entity_1.NotificationType.EMAIL];
        }
    }
    async disableNotificationCategory(tenantId, category) {
        try {
            await this.preferenceRepository.update({ tenantId, notificationCategory: category }, { isEnabled: false, updatedBy: 'tenant' });
            this.logger.log(`Disabled notifications for tenant ${tenantId}, category ${category}`);
        }
        catch (error) {
            this.logger.error(`Failed to disable notifications for tenant ${tenantId}:`, error);
            throw error;
        }
    }
    async enableNotificationCategory(tenantId, category) {
        try {
            const preference = await this.getPreferenceForCategory(tenantId, category);
            if (preference) {
                await this.preferenceRepository.update({ id: preference.id }, { isEnabled: true, updatedBy: 'tenant' });
            }
            else {
                await this.createDefaultPreferences(tenantId);
            }
            this.logger.log(`Enabled notifications for tenant ${tenantId}, category ${category}`);
        }
        catch (error) {
            this.logger.error(`Failed to enable notifications for tenant ${tenantId}:`, error);
            throw error;
        }
    }
    async batchUpdatePreferences(tenantId, categoryPreferences) {
        try {
            const results = [];
            for (const pref of categoryPreferences) {
                const result = await this.updatePreference(tenantId, pref.category, {
                    enabledChannels: pref.enabledChannels,
                    isEnabled: pref.isEnabled,
                    emailFrequency: pref.emailFrequency || 'immediate',
                });
                results.push(result);
            }
            this.logger.log(`Batch updated preferences for tenant ${tenantId}`);
            return results;
        }
        catch (error) {
            this.logger.error(`Failed to batch update preferences for tenant ${tenantId}:`, error);
            throw error;
        }
    }
    async getTenantNotificationSummary(tenantId) {
        try {
            const preferences = await this.getTenantPreferences(tenantId);
            const summary = {
                totalPreferences: preferences.length,
                enabledCategories: preferences.filter(p => p.isEnabled).length,
                emailEnabled: preferences.filter(p => p.enabledChannels.includes(tenant_preference_entity_1.NotificationType.EMAIL)).length,
                smsEnabled: preferences.filter(p => p.enabledChannels.includes(tenant_preference_entity_1.NotificationType.SMS)).length,
                pushEnabled: preferences.filter(p => p.enabledChannels.includes(tenant_preference_entity_1.NotificationType.PUSH)).length,
            };
            return summary;
        }
        catch (error) {
            this.logger.error(`Failed to get notification summary for tenant ${tenantId}:`, error);
            throw error;
        }
    }
};
exports.TenantPreferenceService = TenantPreferenceService;
exports.TenantPreferenceService = TenantPreferenceService = TenantPreferenceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(tenant_preference_entity_1.TenantPreference)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], TenantPreferenceService);
//# sourceMappingURL=tenant-preference.service.js.map