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
exports.VendorMonitoringController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const vendor_metrics_service_1 = require("../monitoring/vendor-metrics.service");
const vendor_alert_service_1 = require("../monitoring/vendor-alert.service");
let VendorMonitoringController = class VendorMonitoringController {
    constructor(metricsService, alertService) {
        this.metricsService = metricsService;
        this.alertService = alertService;
    }
    async getSystemMetrics() {
        return {
            success: true,
            data: await this.metricsService.getMetrics(),
            timestamp: new Date(),
        };
    }
    async getSystemHealth() {
        const health = await this.metricsService.getSystemHealth();
        return {
            success: true,
            data: health,
            timestamp: new Date(),
        };
    }
    async getVendorPerformance(vendorId) {
        try {
            const performance = await this.metricsService.getVendorPerformanceSummary(vendorId);
            return {
                success: true,
                data: performance,
                vendorId,
                timestamp: new Date(),
            };
        }
        catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve vendor performance',
                vendorId,
                timestamp: new Date(),
            };
        }
    }
    async getActiveAlerts() {
        return {
            success: true,
            data: this.alertService.getActiveAlerts(),
            timestamp: new Date(),
        };
    }
    async getAlertHistory(limit) {
        const historyLimit = limit ? parseInt(limit, 10) : 100;
        return {
            success: true,
            data: this.alertService.getAlertHistory(historyLimit),
            timestamp: new Date(),
        };
    }
    async resolveAlert(alertId) {
        try {
            await this.alertService.resolveAlert(alertId);
            return {
                success: true,
                message: 'Alert resolved successfully',
                alertId,
                timestamp: new Date(),
            };
        }
        catch (error) {
            return {
                success: false,
                error: 'Failed to resolve alert',
                alertId,
                timestamp: new Date(),
            };
        }
    }
    async getAlertConfig() {
        return {
            success: true,
            data: this.alertService.getConfig(),
            timestamp: new Date(),
        };
    }
    async getDashboardData() {
        try {
            const [metrics, health, alerts] = await Promise.all([
                this.metricsService.getMetrics(),
                this.metricsService.getSystemHealth(),
                this.alertService.getActiveAlerts(),
            ]);
            return {
                success: true,
                data: {
                    metrics,
                    health,
                    alerts: {
                        active: alerts.length,
                        critical: alerts.filter(a => a.severity === 'CRITICAL').length,
                        high: alerts.filter(a => a.severity === 'HIGH').length,
                        medium: alerts.filter(a => a.severity === 'MEDIUM').length,
                        low: alerts.filter(a => a.severity === 'LOW').length,
                    },
                    summary: {
                        totalVendors: metrics.vendorRegistrations.total,
                        approvedVendors: metrics.vendorRegistrations.approved,
                        pendingVendors: metrics.vendorRegistrations.pending,
                        totalAssignments: metrics.assignments.total,
                        completedAssignments: metrics.assignments.completed,
                        activeAssignments: metrics.assignments.inProgress,
                        completionRate: metrics.performance.completionRate,
                        acceptanceRate: metrics.performance.acceptanceRate,
                        avgCompletionTime: metrics.performance.avgCompletionTime,
                    },
                },
                timestamp: new Date(),
            };
        }
        catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve dashboard data',
                timestamp: new Date(),
            };
        }
    }
    async exportMetrics(format = 'json') {
        try {
            const metrics = await this.metricsService.getMetrics();
            switch (format.toLowerCase()) {
                case 'json':
                    return {
                        success: true,
                        data: metrics,
                        format: 'json',
                        timestamp: new Date(),
                    };
                case 'csv':
                    const csvData = this.convertMetricsToCsv(metrics);
                    return {
                        success: true,
                        data: csvData,
                        format: 'csv',
                        timestamp: new Date(),
                    };
                default:
                    return {
                        success: false,
                        error: 'Unsupported export format',
                        requestedFormat: format,
                        timestamp: new Date(),
                    };
            }
        }
        catch (error) {
            return {
                success: false,
                error: 'Failed to export metrics',
                timestamp: new Date(),
            };
        }
    }
    convertMetricsToCsv(metrics) {
        const csvRows = [];
        csvRows.push('Category,Metric,Value,Timestamp');
        const vendorMetrics = metrics.vendorRegistrations;
        Object.entries(vendorMetrics).forEach(([key, value]) => {
            csvRows.push(`Vendors,${key},${value},${new Date().toISOString()}`);
        });
        const assignmentMetrics = metrics.assignments;
        Object.entries(assignmentMetrics).forEach(([key, value]) => {
            csvRows.push(`Assignments,${key},${value},${new Date().toISOString()}`);
        });
        const performanceMetrics = metrics.performance;
        Object.entries(performanceMetrics).forEach(([key, value]) => {
            csvRows.push(`Performance,${key},${value},${new Date().toISOString()}`);
        });
        return csvRows.join('\n');
    }
};
exports.VendorMonitoringController = VendorMonitoringController;
__decorate([
    (0, common_1.Get)('metrics'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get comprehensive vendor system metrics' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor system metrics retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getSystemMetrics", null);
__decorate([
    (0, common_1.Get)('health'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor system health status' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'System health status retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getSystemHealth", null);
__decorate([
    (0, common_1.Get)('vendor-performance/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get performance summary for a specific vendor' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor performance summary retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getVendorPerformance", null);
__decorate([
    (0, common_1.Get)('alerts'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get active system alerts' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Active alerts retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getActiveAlerts", null);
__decorate([
    (0, common_1.Get)('alerts/history'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get alert history' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Alert history retrieved successfully' }),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getAlertHistory", null);
__decorate([
    (0, common_1.Get)('alerts/:alertId/resolve'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Resolve an active alert' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Alert resolved successfully' }),
    __param(0, (0, common_1.Param)('alertId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "resolveAlert", null);
__decorate([
    (0, common_1.Get)('config'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get alert configuration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Alert configuration retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getAlertConfig", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Get comprehensive dashboard data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Dashboard data retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "getDashboardData", null);
__decorate([
    (0, common_1.Get)('export/metrics'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, swagger_1.ApiOperation)({ summary: 'Export metrics data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Metrics data exported successfully' }),
    __param(0, (0, common_1.Query)('format')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorMonitoringController.prototype, "exportMetrics", null);
exports.VendorMonitoringController = VendorMonitoringController = __decorate([
    (0, swagger_1.ApiTags)('vendor-monitoring'),
    (0, common_1.Controller)('api/vendor-monitoring'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [vendor_metrics_service_1.VendorMetricsService,
        vendor_alert_service_1.VendorAlertService])
], VendorMonitoringController);
//# sourceMappingURL=vendor-monitoring.controller.js.map