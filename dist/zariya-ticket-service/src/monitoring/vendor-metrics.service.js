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
var VendorMetricsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorMetricsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const assignment_entity_1 = require("../entities/assignment.entity");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
const assignment_entity_2 = require("../entities/assignment.entity");
const schedule_1 = require("@nestjs/schedule");
let VendorMetricsService = VendorMetricsService_1 = class VendorMetricsService {
    constructor(assignmentRepository, vendorProfileRepository) {
        this.assignmentRepository = assignmentRepository;
        this.vendorProfileRepository = vendorProfileRepository;
        this.logger = new common_1.Logger(VendorMetricsService_1.name);
        this.metrics = {
            vendorRegistrations: { total: 0, pending: 0, approved: 0, rejected: 0 },
            assignments: { total: 0, assigned: 0, inProgress: 0, completed: 0, failed: 0 },
            performance: { avgCompletionTime: 0, acceptanceRate: 0, completionRate: 0 },
            system: { lastUpdate: new Date(), healthy: true }
        };
    }
    async onModuleInit() {
        await this.initializeMetrics();
        this.logger.log('Vendor metrics service initialized');
    }
    async initializeMetrics() {
        try {
            await this.updateVendorMetrics();
            await this.updateAssignmentMetrics();
            await this.updatePerformanceMetrics();
            this.metrics.system.lastUpdate = new Date();
            this.logger.log('Initial metrics collection completed');
        }
        catch (error) {
            this.logger.error('Failed to initialize metrics:', error);
            this.metrics.system.healthy = false;
        }
    }
    async updateAllMetrics() {
        try {
            await Promise.all([
                this.updateVendorMetrics(),
                this.updateAssignmentMetrics(),
                this.updatePerformanceMetrics(),
            ]);
            this.metrics.system.lastUpdate = new Date();
            this.metrics.system.healthy = true;
            this.logger.debug('Metrics updated successfully');
        }
        catch (error) {
            this.logger.error('Failed to update metrics:', error);
            this.metrics.system.healthy = false;
            await this.triggerMonitoringAlert('METRICS_UPDATE_FAILED', error);
        }
    }
    async updateVendorMetrics() {
        try {
            const vendorStats = await this.vendorProfileRepository
                .createQueryBuilder('vendor')
                .select('vendor.approvalStatus, COUNT(*) as count')
                .groupBy('vendor.approvalStatus')
                .getRawMany();
            this.metrics.vendorRegistrations = {
                total: vendorStats.reduce((sum, stat) => sum + parseInt(stat.count), 0),
                pending: vendorStats.find(s => s.approvalStatus === 'PENDING')?.count || 0,
                approved: vendorStats.find(s => s.approvalStatus === 'APPROVED')?.count || 0,
                rejected: vendorStats.find(s => s.approvalStatus === 'REJECTED')?.count || 0,
            };
            this.logger.debug(`Vendor metrics updated: ${JSON.stringify(this.metrics.vendorRegistrations)}`);
        }
        catch (error) {
            this.logger.error('Failed to update vendor metrics:', error);
            throw error;
        }
    }
    async updateAssignmentMetrics() {
        try {
            const assignmentStats = await this.assignmentRepository
                .createQueryBuilder('assignment')
                .select('assignment.status, COUNT(*) as count')
                .where('assignment.assignmentType = :type', { type: 'VENDOR' })
                .groupBy('assignment.status')
                .getRawMany();
            this.metrics.assignments = {
                total: assignmentStats.reduce((sum, stat) => sum + parseInt(stat.count), 0),
                assigned: assignmentStats.find(s => s.status === 'VENDOR_ASSIGNED')?.count || 0,
                inProgress: assignmentStats.find(s => s.status === 'VENDOR_IN_PROGRESS')?.count || 0,
                completed: assignmentStats.find(s => s.status === 'VENDOR_COMPLETED')?.count || 0,
                failed: assignmentStats.find(s => s.status === 'VENDOR_FAILED')?.count || 0,
            };
            this.logger.debug(`Assignment metrics updated: ${JSON.stringify(this.metrics.assignments)}`);
        }
        catch (error) {
            this.logger.error('Failed to update assignment metrics:', error);
            throw error;
        }
    }
    async updatePerformanceMetrics() {
        try {
            const completedAssignments = await this.assignmentRepository
                .createQueryBuilder('assignment')
                .where('assignment.assignmentType = :type', { type: 'VENDOR' })
                .andWhere('assignment.status = :status', { status: 'VENDOR_COMPLETED' })
                .getMany();
            let totalTime = 0;
            let validAssignments = 0;
            for (const assignment of completedAssignments) {
                if (assignment.createdAt && assignment.updatedAt) {
                    const completionTime = assignment.updatedAt.getTime() - assignment.createdAt.getTime();
                    totalTime += completionTime;
                    validAssignments++;
                }
            }
            const avgCompletionTime = validAssignments > 0 ? totalTime / validAssignments : 0;
            const totalAssignments = this.metrics.assignments.total;
            const acceptanceRate = totalAssignments > 0
                ? (this.metrics.assignments.inProgress + this.metrics.assignments.completed + this.metrics.assignments.failed) / totalAssignments
                : 0;
            const completionRate = totalAssignments > 0
                ? this.metrics.assignments.completed / totalAssignments
                : 0;
            this.metrics.performance = {
                avgCompletionTime,
                acceptanceRate,
                completionRate,
            };
            this.logger.debug(`Performance metrics updated: ${JSON.stringify(this.metrics.performance)}`);
        }
        catch (error) {
            this.logger.error('Failed to update performance metrics:', error);
            throw error;
        }
    }
    getMetrics() {
        return {
            ...this.metrics,
            system: {
                ...this.metrics.system,
                uptime: process.uptime(),
                memoryUsage: process.memoryUsage(),
            },
        };
    }
    getVendorPerformanceSummary(vendorId) {
        return this.assignmentRepository
            .createQueryBuilder('assignment')
            .leftJoin('assignment.vendor', 'vendor')
            .where('vendor.id = :vendorId', { vendorId })
            .andWhere('assignment.assignmentType = :type', { type: 'VENDOR' })
            .select([
            'COUNT(*) as totalAssignments',
            'SUM(CASE WHEN assignment.status = :completed THEN 1 ELSE 0 END) as completedAssignments',
            'SUM(CASE WHEN assignment.status = :inProgress THEN 1 ELSE 0 END) as inProgressAssignments',
            'SUM(CASE WHEN assignment.status = :failed THEN 1 ELSE 0 END) as failedAssignments',
            'AVG(EXTRACT(EPOCH FROM (assignment.updatedAt - assignment.createdAt))) as avgCompletionTimeHours'
        ])
            .setParameters({
            completed: assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED,
            inProgress: assignment_entity_2.AssignmentStatus.VENDOR_IN_PROGRESS,
            failed: assignment_entity_2.AssignmentStatus.VENDOR_FAILED,
        })
            .getRawOne();
    }
    async getSystemHealth() {
        try {
            await this.vendorProfileRepository.query('SELECT 1');
            const now = new Date();
            const lastUpdate = new Date(this.metrics.system.lastUpdate);
            const timeSinceUpdate = now.getTime() - lastUpdate.getTime();
            const isFresh = timeSinceUpdate < 10 * 60 * 1000;
            return {
                status: this.metrics.system.healthy && isFresh ? 'HEALTHY' : 'DEGRADED',
                database: 'CONNECTED',
                metrics: {
                    lastUpdate: this.metrics.system.lastUpdate,
                    isFresh,
                    age: timeSinceUpdate,
                },
                uptime: process.uptime(),
            };
        }
        catch (error) {
            this.logger.error('Health check failed:', error);
            return {
                status: 'UNHEALTHY',
                database: 'DISCONNECTED',
                error: error.message,
                uptime: process.uptime(),
            };
        }
    }
    async triggerMonitoringAlert(alertType, error) {
        this.logger.error(`Alert triggered: ${alertType}`, error);
    }
    async checkForAnomalies() {
        try {
            await this.checkVendorRegistrationAnomalies();
            await this.checkAssignmentAnomalies();
            await this.checkPerformanceAnomalies();
        }
        catch (error) {
            this.logger.error('Anomaly detection failed:', error);
            await this.triggerMonitoringAlert('ANOMALY_DETECTION_FAILED', error);
        }
    }
    async checkVendorRegistrationAnomalies() {
        const recentRegistrations = await this.vendorProfileRepository
            .createQueryBuilder('vendor')
            .where('vendor.createdAt > :date', {
            date: new Date(Date.now() - 24 * 60 * 60 * 1000)
        })
            .getCount();
        if (recentRegistrations > 100) {
            await this.triggerMonitoringAlert('HIGH_VENDOR_REGISTRATION', {
                message: `Unusual vendor registration activity: ${recentRegistrations} registrations in 24 hours`,
                count: recentRegistrations,
            });
        }
    }
    async checkAssignmentAnomalies() {
        const recentAssignments = await this.assignmentRepository
            .createQueryBuilder('assignment')
            .where('assignment.createdAt > :date', {
            date: new Date(Date.now() - 60 * 60 * 1000)
        })
            .andWhere('assignment.assignmentType = :type', { type: 'VENDOR' })
            .getCount();
        if (recentAssignments > 50) {
            await this.triggerMonitoringAlert('HIGH_ASSIGNMENT_ACTIVITY', {
                message: `Unusual assignment activity: ${recentAssignments} assignments in 1 hour`,
                count: recentAssignments,
            });
        }
    }
    async checkPerformanceAnomalies() {
        if (this.metrics.performance.completionRate < 0.7) {
            await this.triggerMonitoringAlert('LOW_COMPLETION_RATE', {
                message: `Low vendor completion rate detected: ${(this.metrics.performance.completionRate * 100).toFixed(1)}%`,
                rate: this.metrics.performance.completionRate,
            });
        }
        if (this.metrics.performance.acceptanceRate < 0.8) {
            await this.triggerMonitoringAlert('LOW_ACCEPTANCE_RATE', {
                message: `Low vendor acceptance rate detected: ${(this.metrics.performance.acceptanceRate * 100).toFixed(1)}%`,
                rate: this.metrics.performance.acceptanceRate,
            });
        }
    }
};
exports.VendorMetricsService = VendorMetricsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMetricsService.prototype, "updateAllMetrics", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorMetricsService.prototype, "checkForAnomalies", null);
exports.VendorMetricsService = VendorMetricsService = VendorMetricsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(1, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], VendorMetricsService);
//# sourceMappingURL=vendor-metrics.service.js.map