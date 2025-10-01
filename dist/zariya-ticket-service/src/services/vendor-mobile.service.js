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
var VendorMobileService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorMobileService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
const assignment_entity_1 = require("../entities/assignment.entity");
const vendor_rating_entity_1 = require("../entities/vendor-rating.entity");
let VendorMobileService = VendorMobileService_1 = class VendorMobileService {
    constructor(vendorRepository, assignmentRepository, ratingRepository) {
        this.vendorRepository = vendorRepository;
        this.assignmentRepository = assignmentRepository;
        this.ratingRepository = ratingRepository;
        this.logger = new common_1.Logger(VendorMobileService_1.name);
        this.connectedDevices = new Map();
    }
    async registerDevice(vendorId, deviceInfo) {
        try {
            const vendor = await this.vendorRepository.findOne({
                where: { id: vendorId },
            });
            if (!vendor) {
                return { success: false, message: 'Vendor not found' };
            }
            this.connectedDevices.set(`${vendorId}_${deviceInfo.deviceId}`, {
                ...deviceInfo,
                lastActiveAt: new Date(),
            });
            if (deviceInfo.pushToken) {
                this.logger.log(`Push token registered for vendor ${vendorId}: ${deviceInfo.pushToken}`);
            }
            this.logger.log(`Device registered for vendor ${vendorId}`);
            return { success: true, message: 'Device registered successfully' };
        }
        catch (error) {
            this.logger.error('Failed to register device:', error);
            return { success: false, message: 'Failed to register device' };
        }
    }
    async unregisterDevice(vendorId, deviceId) {
        try {
            const deviceKey = `${vendorId}_${deviceId}`;
            const deviceInfo = this.connectedDevices.get(deviceKey);
            if (deviceInfo) {
                if (deviceInfo.pushToken) {
                    this.logger.log(`Push token unregistered for device ${deviceId}`);
                }
                this.connectedDevices.delete(deviceKey);
                this.logger.log(`Device unregistered for vendor ${vendorId}`);
                return { success: true, message: 'Device unregistered successfully' };
            }
            return { success: false, message: 'Device not found' };
        }
        catch (error) {
            this.logger.error('Failed to unregister device:', error);
            return { success: false, message: 'Failed to unregister device' };
        }
    }
    async updateDeviceSettings(vendorId, deviceId, settings) {
        try {
            const deviceKey = `${vendorId}_${deviceId}`;
            const deviceInfo = this.connectedDevices.get(deviceKey);
            if (!deviceInfo) {
                return { success: false, message: 'Device not found' };
            }
            this.connectedDevices.set(deviceKey, {
                ...deviceInfo,
                lastActiveAt: new Date(),
            });
            this.logger.log(`Settings updated for device ${deviceId} of vendor ${vendorId}`);
            return { success: true, message: 'Settings updated successfully' };
        }
        catch (error) {
            this.logger.error('Failed to update device settings:', error);
            return { success: false, message: 'Failed to update settings' };
        }
    }
    async getMobileDashboard(vendorId) {
        try {
            const assignments = await this.assignmentRepository.find({
                where: { vendorId },
                order: { createdAt: 'DESC' },
                take: 10,
            });
            const activeAssignments = assignments.filter(a => ['ASSIGNED', 'IN_PROGRESS', 'ACCEPTED'].includes(a.status)).length;
            const completedAssignments = assignments.filter(a => a.status === 'VENDOR_COMPLETED').length;
            const ratings = await this.ratingRepository.find({
                where: { vendorId, status: vendor_rating_entity_1.RatingStatus.APPROVED },
                order: { createdAt: 'DESC' },
            });
            const averageRating = ratings.length > 0
                ? ratings.reduce((sum, r) => sum + r.overallRating, 0) / ratings.length
                : 0;
            const pendingRatings = ratings.filter(r => r.status === 'PENDING').length;
            const vendor = await this.vendorRepository.findOne({
                where: { id: vendorId },
            });
            const totalEarnings = vendor?.totalRatings * 100 || 0;
            const dashboardData = {
                summary: {
                    activeAssignments,
                    completedAssignments,
                    pendingRatings,
                    averageRating: Math.round(averageRating * 100) / 100,
                    totalEarnings,
                },
                recentAssignments: assignments.slice(0, 5).map(assignment => ({
                    id: assignment.id,
                    ticketTitle: `Ticket #${assignment.ticketId}`,
                    status: assignment.status,
                    assignedAt: assignment.createdAt,
                })),
                upcomingSchedule: assignments
                    .filter(a => a.status === 'VENDOR_ASSIGNED' || a.status === 'VENDOR_IN_PROGRESS')
                    .slice(0, 3)
                    .map(assignment => ({
                    id: assignment.id,
                    ticketTitle: `Ticket #${assignment.ticketId}`,
                    scheduledDate: assignment.createdAt,
                    estimatedDuration: 60,
                })),
                notifications: [],
            };
            return dashboardData;
        }
        catch (error) {
            this.logger.error('Failed to get mobile dashboard:', error);
            throw error;
        }
    }
    async syncData(vendorId, lastSync) {
        try {
            const assignments = await this.assignmentRepository.find({
                where: {
                    vendorId,
                    updatedAt: (0, typeorm_2.MoreThan)(lastSync),
                },
            });
            const ratings = await this.ratingRepository.find({
                where: {
                    vendorId,
                    updatedAt: (0, typeorm_2.MoreThan)(lastSync),
                },
            });
            const notifications = [];
            return {
                assignments,
                ratings,
                notifications,
                hasMore: false,
            };
        }
        catch (error) {
            this.logger.error('Failed to sync data:', error);
            throw error;
        }
    }
    async sendPushNotification(vendorId, notification) {
        try {
            const deviceTokens = [];
            for (const [deviceKey, deviceInfo] of this.connectedDevices) {
                if (deviceKey.startsWith(vendorId) && deviceInfo.pushToken) {
                    deviceTokens.push(deviceInfo.pushToken);
                }
            }
            if (deviceTokens.length === 0) {
                return { success: true, sentCount: 0 };
            }
            const results = await Promise.allSettled(deviceTokens.map(async (token) => {
                this.logger.log(`Would send push notification to ${token}: ${notification.title} - ${notification.message}`);
                return { success: true };
            }));
            const sentCount = results.filter(r => r.status === 'fulfilled').length;
            this.logger.log(`Push notification sent to ${sentCount}/${deviceTokens.length} devices for vendor ${vendorId}`);
            return { success: true, sentCount };
        }
        catch (error) {
            this.logger.error('Failed to send push notification:', error);
            return { success: false, sentCount: 0 };
        }
    }
    async getVendorActivity(vendorId, period = 'week') {
        try {
            const now = new Date();
            let startDate;
            switch (period) {
                case 'day':
                    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                    break;
                case 'week':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
            }
            const assignments = Array.from({ length: 7 }, (_, i) => {
                const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
                return {
                    date: date.toISOString().split('T')[0],
                    count: Math.floor(Math.random() * 5) + 1,
                    completed: Math.floor(Math.random() * 3),
                };
            });
            const ratings = Array.from({ length: 7 }, (_, i) => {
                const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
                return {
                    date: date.toISOString().split('T')[0],
                    averageRating: Math.random() * 2 + 3,
                    count: Math.floor(Math.random() * 3),
                };
            });
            const earnings = Array.from({ length: 7 }, (_, i) => {
                const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
                return {
                    date: date.toISOString().split('T')[0],
                    amount: Math.random() * 500 + 100,
                };
            });
            return { assignments, ratings, earnings };
        }
        catch (error) {
            this.logger.error('Failed to get vendor activity:', error);
            throw error;
        }
    }
    async trackMobileUsage(vendorId, deviceId, action, metadata) {
        try {
            const deviceKey = `${vendorId}_${deviceId}`;
            const deviceInfo = this.connectedDevices.get(deviceKey);
            if (deviceInfo) {
                this.connectedDevices.set(deviceKey, {
                    ...deviceInfo,
                    lastActiveAt: new Date(),
                });
            }
            this.logger.debug(`Mobile action tracked: ${action} for vendor ${vendorId}`, metadata);
        }
        catch (error) {
            this.logger.error('Failed to track mobile usage:', error);
        }
    }
    getConnectedDevices(vendorId) {
        const devices = [];
        for (const [deviceKey, deviceInfo] of this.connectedDevices) {
            if (!vendorId || deviceKey.startsWith(vendorId)) {
                devices.push(deviceInfo);
            }
        }
        return devices;
    }
    async cleanupInactiveDevices() {
        try {
            const cutoffTime = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const devicesToRemove = [];
            for (const [deviceKey, deviceInfo] of this.connectedDevices) {
                if (deviceInfo.lastActiveAt < cutoffTime) {
                    devicesToRemove.push(deviceKey);
                }
            }
            for (const deviceKey of devicesToRemove) {
                const deviceInfo = this.connectedDevices.get(deviceKey);
                if (deviceInfo?.pushToken) {
                    this.logger.log(`Unregistering push token for inactive device: ${deviceInfo.pushToken}`);
                }
                this.connectedDevices.delete(deviceKey);
            }
            if (devicesToRemove.length > 0) {
                this.logger.log(`Cleaned up ${devicesToRemove.length} inactive devices`);
            }
        }
        catch (error) {
            this.logger.error('Failed to cleanup inactive devices:', error);
        }
    }
};
exports.VendorMobileService = VendorMobileService;
exports.VendorMobileService = VendorMobileService = VendorMobileService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __param(1, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(2, (0, typeorm_1.InjectRepository)(vendor_rating_entity_1.VendorRating)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], VendorMobileService);
//# sourceMappingURL=vendor-mobile.service.js.map