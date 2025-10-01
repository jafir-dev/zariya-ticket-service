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
var VendorAlertService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorAlertService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
let VendorAlertService = VendorAlertService_1 = class VendorAlertService {
    constructor() {
        this.logger = new common_1.Logger(VendorAlertService_1.name);
        this.activeAlerts = new Map();
        this.alertHistory = [];
        this.config = {
            enabled: true,
            severity: 'MEDIUM',
            channels: ['EMAIL', 'SLACK'],
            thresholds: {
                vendorResponseTime: 24,
                assignmentCompletionRate: 70,
                systemErrorRate: 5,
                databaseConnectionPool: 80,
            },
        };
        this.logger.log('Vendor alert service initialized');
    }
    async sendAlert(payload) {
        if (!this.config.enabled) {
            this.logger.debug('Alerting is disabled, skipping alert:', payload);
            return;
        }
        try {
            const alertId = `${payload.type}_${Date.now()}`;
            this.activeAlerts.set(alertId, payload);
            this.alertHistory.push(payload);
            await Promise.all(this.config.channels.map(channel => this.sendToChannel(channel, payload)));
            this.logger.warn(`Alert sent: ${payload.title} - ${payload.message}`);
        }
        catch (error) {
            this.logger.error('Failed to send alert:', error);
        }
    }
    async sendToChannel(channel, payload) {
        try {
            switch (channel) {
                case 'EMAIL':
                    await this.sendEmailAlert(payload);
                    break;
                case 'SMS':
                    await this.sendSmsAlert(payload);
                    break;
                case 'SLACK':
                    await this.sendSlackAlert(payload);
                    break;
                case 'PAGERDUTY':
                    await this.sendPagerDutyAlert(payload);
                    break;
                default:
                    this.logger.warn(`Unknown alert channel: ${channel}`);
            }
        }
        catch (error) {
            this.logger.error(`Failed to send alert to ${channel}:`, error);
        }
    }
    async sendEmailAlert(payload) {
        this.logger.debug(`Email alert would be sent for: ${payload.title}`);
    }
    async sendSmsAlert(payload) {
        if (payload.severity !== 'HIGH' && payload.severity !== 'CRITICAL') {
            return;
        }
        this.logger.debug(`SMS alert would be sent for: ${payload.title}`);
    }
    async sendSlackAlert(payload) {
        this.logger.debug(`Slack alert would be sent for: ${payload.title}`);
    }
    async sendPagerDutyAlert(payload) {
        if (payload.severity !== 'CRITICAL') {
            return;
        }
        this.logger.debug(`PagerDuty alert would be sent for: ${payload.title}`);
    }
    getSeverityColor(severity) {
        switch (severity) {
            case 'CRITICAL':
                return 'danger';
            case 'HIGH':
                return 'warning';
            case 'MEDIUM':
                return '#FFA500';
            case 'LOW':
                return 'good';
            default:
                return '#808080';
        }
    }
    async alertVendorAssignmentTimeout(vendorId, assignmentId, hoursElapsed) {
        await this.sendAlert({
            type: 'VENDOR_ASSIGNMENT_TIMEOUT',
            severity: hoursElapsed > 48 ? 'HIGH' : 'MEDIUM',
            title: 'Vendor Assignment Timeout',
            message: `Vendor ${vendorId} has not responded to assignment ${assignmentId} for ${hoursElapsed} hours`,
            details: {
                vendorId,
                assignmentId,
                hoursElapsed,
                threshold: this.config.thresholds.vendorResponseTime,
            },
            timestamp: new Date(),
            source: 'assignment-system',
        });
    }
    async alertLowCompletionRate(completionRate, totalAssignments) {
        await this.sendAlert({
            type: 'LOW_COMPLETION_RATE',
            severity: completionRate < 50 ? 'HIGH' : 'MEDIUM',
            title: 'Low Vendor Completion Rate',
            message: `Vendor completion rate is ${(completionRate * 100).toFixed(1)}% (${totalAssignments} total assignments)`,
            details: {
                completionRate,
                totalAssignments,
                threshold: this.config.thresholds.assignmentCompletionRate,
            },
            timestamp: new Date(),
            source: 'vendor-system',
        });
    }
    async alertSystemErrorRateExceeded(errorRate, totalRequests) {
        await this.sendAlert({
            type: 'HIGH_ERROR_RATE',
            severity: errorRate > 10 ? 'CRITICAL' : 'HIGH',
            title: 'High System Error Rate',
            message: `System error rate is ${(errorRate * 100).toFixed(1)}% (${totalRequests} total requests)`,
            details: {
                errorRate,
                totalRequests,
                threshold: this.config.thresholds.systemErrorRate,
            },
            timestamp: new Date(),
            source: 'system-health',
        });
    }
    async alertDatabaseConnectionPoolHigh(usagePercentage) {
        await this.sendAlert({
            type: 'DATABASE_CONNECTION_POOL_HIGH',
            severity: usagePercentage > 90 ? 'CRITICAL' : 'HIGH',
            title: 'Database Connection Pool Usage High',
            message: `Database connection pool usage is at ${usagePercentage.toFixed(1)}%`,
            details: {
                usagePercentage,
                threshold: this.config.thresholds.databaseConnectionPool,
            },
            timestamp: new Date(),
            source: 'system-health',
        });
    }
    async alertVendorRegistrationAnomaly(registrationCount, timeWindow) {
        await this.sendAlert({
            type: 'VENDOR_REGISTRATION_ANOMALY',
            severity: registrationCount > 200 ? 'CRITICAL' : 'HIGH',
            title: 'Vendor Registration Anomaly',
            message: `Unusual vendor registration activity: ${registrationCount} registrations in ${timeWindow}`,
            details: {
                registrationCount,
                timeWindow,
                expectedNormalRate: registrationCount / 10,
            },
            timestamp: new Date(),
            source: 'vendor-system',
        });
    }
    async alertNotificationDeliveryFailure(notificationType, failureCount) {
        await this.sendAlert({
            type: 'NOTIFICATION_DELIVERY_FAILURE',
            severity: failureCount > 100 ? 'HIGH' : 'MEDIUM',
            title: 'Notification Delivery Failure',
            message: `${failureCount} ${notificationType} notifications failed to deliver`,
            details: {
                notificationType,
                failureCount,
                timestamp: new Date(),
            },
            timestamp: new Date(),
            source: 'notification-system',
        });
    }
    getActiveAlerts() {
        return Array.from(this.activeAlerts.values());
    }
    getAlertHistory(limit = 100) {
        return this.alertHistory.slice(-limit);
    }
    async resolveAlert(alertId) {
        if (this.activeAlerts.has(alertId)) {
            const alert = this.activeAlerts.get(alertId);
            this.activeAlerts.delete(alertId);
            this.logger.log(`Alert resolved: ${alert?.title}`);
        }
    }
    async cleanupOldAlerts() {
        try {
            const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            this.alertHistory = this.alertHistory.filter(alert => alert.timestamp > oneWeekAgo);
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            for (const [alertId, alert] of this.activeAlerts.entries()) {
                if (alert.timestamp < oneDayAgo) {
                    await this.resolveAlert(alertId);
                }
            }
            this.logger.debug(`Alert cleanup completed. Active: ${this.activeAlerts.size}, History: ${this.alertHistory.length}`);
        }
        catch (error) {
            this.logger.error('Alert cleanup failed:', error);
        }
    }
    async checkAlertThresholds() {
        try {
            this.logger.debug('Checking alert thresholds...');
        }
        catch (error) {
            this.logger.error('Threshold check failed:', error);
        }
    }
    updateConfig(config) {
        this.config = { ...this.config, ...config };
        this.logger.log('Alert configuration updated:', this.config);
    }
    getConfig() {
        return { ...this.config };
    }
};
exports.VendorAlertService = VendorAlertService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorAlertService.prototype, "cleanupOldAlerts", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_30_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorAlertService.prototype, "checkAlertThresholds", null);
exports.VendorAlertService = VendorAlertService = VendorAlertService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], VendorAlertService);
//# sourceMappingURL=vendor-alert.service.js.map