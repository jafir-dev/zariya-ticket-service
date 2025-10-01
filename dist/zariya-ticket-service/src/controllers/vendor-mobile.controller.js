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
exports.VendorMobileController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const vendor_mobile_service_1 = require("../services/vendor-mobile.service");
let VendorMobileController = class VendorMobileController {
    constructor(mobileService) {
        this.mobileService = mobileService;
    }
    async registerDevice(req, deviceInfo) {
        const vendorId = req.user.userId;
        return await this.mobileService.registerDevice(vendorId, deviceInfo);
    }
    async unregisterDevice(req, deviceId) {
        const vendorId = req.user.userId;
        return await this.mobileService.unregisterDevice(vendorId, deviceId);
    }
    async updateDeviceSettings(req, deviceId, settings) {
        const vendorId = req.user.userId;
        return await this.mobileService.updateDeviceSettings(vendorId, deviceId, settings);
    }
    async getDashboard(req) {
        try {
            const vendorId = req.user.userId;
            const dashboard = await this.mobileService.getMobileDashboard(vendorId);
            return {
                success: true,
                data: dashboard,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async syncData(req, lastSync) {
        try {
            const vendorId = req.user.userId;
            const lastSyncDate = new Date(lastSync);
            const syncData = await this.mobileService.syncData(vendorId, lastSyncDate);
            return {
                success: true,
                data: syncData,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async trackUsage(req, body) {
        try {
            const vendorId = req.user.userId;
            await this.mobileService.trackMobileUsage(vendorId, body.deviceId, body.action, body.metadata);
            return {
                success: true,
                message: 'Usage tracked successfully',
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getActivity(req, period = 'week') {
        try {
            const vendorId = req.user.userId;
            const activity = await this.mobileService.getVendorActivity(vendorId, period);
            return {
                success: true,
                data: activity,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async sendTestNotification(req, body) {
        try {
            const vendorId = req.user.userId;
            const result = await this.mobileService.sendPushNotification(vendorId, {
                title: body.title,
                message: body.message,
                type: 'test',
            });
            return {
                success: result.success,
                sentCount: result.sentCount,
                message: `Notification sent to ${result.sentCount} devices`,
            };
        }
        catch (error) {
            return {
                success: false,
                sentCount: 0,
                error: error.message,
            };
        }
    }
    async getDevices(req) {
        try {
            const vendorId = req.user.userId;
            const devices = this.mobileService.getConnectedDevices(vendorId);
            return {
                success: true,
                data: devices,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getAllConnectedDevices() {
        try {
            const devices = this.mobileService.getConnectedDevices();
            return {
                success: true,
                data: devices,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getMobileStats() {
        try {
            const devices = this.mobileService.getConnectedDevices();
            const totalDevices = devices.length;
            const platformCounts = devices.reduce((acc, device) => {
                acc[device.platform] = (acc[device.platform] || 0) + 1;
                return acc;
            }, {});
            const activeDevices = devices.filter(d => d.lastActiveAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;
            const pushEnabledDevices = devices.filter(d => d.pushToken).length;
            const stats = {
                totalDevices,
                activeDevices,
                platformDistribution: {
                    ios: platformCounts.ios || 0,
                    android: platformCounts.android || 0,
                },
                averageAppVersion: '1.0.0',
                pushEnabledDevices,
                dailyActiveUsers: Math.floor(activeDevices * 0.8),
                weeklyActiveUsers: activeDevices,
                monthlyActiveUsers: totalDevices,
            };
            return {
                success: true,
                data: stats,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async cleanupInactiveDevices() {
        try {
            await this.mobileService.cleanupInactiveDevices();
            return {
                success: true,
                message: 'Inactive devices cleaned up successfully',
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
exports.VendorMobileController = VendorMobileController;
__decorate([
    (0, common_1.Post)('register-device'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Register a mobile device for push notifications' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                deviceId: { type: 'string', example: 'ios-device-123' },
                platform: { type: 'string', enum: ['ios', 'android'], example: 'ios' },
                appVersion: { type: 'string', example: '1.0.0' },
                pushToken: { type: 'string', example: 'expo-push-token-123' },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Device registered successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor not found' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "registerDevice", null);
__decorate([
    (0, common_1.Delete)('unregister-device/:deviceId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Unregister a mobile device' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Device unregistered successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Device not found' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('deviceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "unregisterDevice", null);
__decorate([
    (0, common_1.Put)('settings/:deviceId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Update mobile app settings' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                enablePushNotifications: { type: 'boolean', example: true },
                enableLocationServices: { type: 'boolean', example: true },
                enableBackgroundSync: { type: 'boolean', example: true },
                notificationPreferences: {
                    type: 'object',
                    properties: {
                        newAssignments: { type: 'boolean' },
                        assignmentUpdates: { type: 'boolean' },
                        ratingNotifications: { type: 'boolean' },
                        paymentNotifications: { type: 'boolean' },
                        systemNotifications: { type: 'boolean' },
                    },
                },
                syncSettings: {
                    type: 'object',
                    properties: {
                        autoSync: { type: 'boolean' },
                        syncInterval: { type: 'number' },
                        syncOnWifiOnly: { type: 'boolean' },
                    },
                },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Settings updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Device not found' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('deviceId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "updateDeviceSettings", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get mobile dashboard data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Dashboard data retrieved successfully' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "getDashboard", null);
__decorate([
    (0, common_1.Get)('sync'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Sync data since last sync' }),
    (0, swagger_1.ApiQuery)({ name: 'lastSync', required: true, type: 'string', example: '2024-01-01T00:00:00.000Z' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Data synced successfully' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('lastSync')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "syncData", null);
__decorate([
    (0, common_1.Post)('track-usage'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Track mobile app usage' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                deviceId: { type: 'string', example: 'ios-device-123' },
                action: { type: 'string', example: 'assignment_accepted' },
                metadata: { type: 'object', example: { assignmentId: '123', duration: 5000 } },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Usage tracked successfully' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "trackUsage", null);
__decorate([
    (0, common_1.Get)('activity'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor activity data' }),
    (0, swagger_1.ApiQuery)({ name: 'period', required: false, enum: ['day', 'week', 'month'], example: 'week' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Activity data retrieved successfully' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "getActivity", null);
__decorate([
    (0, common_1.Post)('test-notification'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Send test push notification' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                title: { type: 'string', example: 'Test Notification' },
                message: { type: 'string', example: 'This is a test notification' },
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Test notification sent successfully' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "sendTestNotification", null);
__decorate([
    (0, common_1.Get)('devices'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor registered devices' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Devices retrieved successfully' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "getDevices", null);
__decorate([
    (0, common_1.Get)('admin/connected-devices'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get all connected devices (admin)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Devices retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "getAllConnectedDevices", null);
__decorate([
    (0, common_1.Get)('admin/mobile-stats'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get mobile app usage statistics (admin)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Statistics retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "getMobileStats", null);
__decorate([
    (0, common_1.Post)('admin/cleanup-inactive-devices'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Clean up inactive devices (admin)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Cleanup completed successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMobileController.prototype, "cleanupInactiveDevices", null);
exports.VendorMobileController = VendorMobileController = __decorate([
    (0, swagger_1.ApiTags)('vendor-mobile'),
    (0, common_1.Controller)('api/vendor-mobile'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [vendor_mobile_service_1.VendorMobileService])
], VendorMobileController);
//# sourceMappingURL=vendor-mobile.controller.js.map