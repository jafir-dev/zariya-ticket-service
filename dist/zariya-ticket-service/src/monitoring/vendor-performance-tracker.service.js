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
var VendorPerformanceTrackerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorPerformanceTrackerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const assignment_entity_1 = require("../entities/assignment.entity");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
const assignment_entity_2 = require("../entities/assignment.entity");
const schedule_1 = require("@nestjs/schedule");
let VendorPerformanceTrackerService = VendorPerformanceTrackerService_1 = class VendorPerformanceTrackerService {
    constructor(assignmentRepository, vendorProfileRepository) {
        this.assignmentRepository = assignmentRepository;
        this.vendorProfileRepository = vendorProfileRepository;
        this.logger = new common_1.Logger(VendorPerformanceTrackerService_1.name);
        this.performanceCache = new Map();
        this.alerts = [];
    }
    async onModuleInit() {
        await this.initializePerformanceTracking();
        this.logger.log('Vendor performance tracker initialized');
    }
    async initializePerformanceTracking() {
        try {
            await this.updateAllVendorPerformance();
            this.logger.log('Initial performance tracking completed');
        }
        catch (error) {
            this.logger.error('Failed to initialize performance tracking:', error);
        }
    }
    async updateAllVendorPerformance() {
        try {
            const vendors = await this.vendorProfileRepository.find({
                where: { approvalStatus: 'APPROVED' },
            });
            for (const vendor of vendors) {
                try {
                    const metrics = await this.calculateVendorPerformance(vendor.id);
                    this.performanceCache.set(vendor.id, metrics);
                    await this.checkPerformanceThresholds(metrics);
                }
                catch (error) {
                    this.logger.error(`Failed to calculate performance for vendor ${vendor.id}:`, error);
                }
            }
            this.logger.debug(`Updated performance for ${vendors.length} vendors`);
        }
        catch (error) {
            this.logger.error('Failed to update vendor performance:', error);
        }
    }
    async calculateVendorPerformance(vendorId) {
        const vendor = await this.vendorProfileRepository.findOne({
            where: { userId: vendorId },
        });
        if (!vendor) {
            throw new Error(`Vendor not found: ${vendorId}`);
        }
        const assignments = await this.assignmentRepository.find({
            where: {
                vendorId,
                assignmentType: 'VENDOR',
            },
            order: { createdAt: 'DESC' },
        });
        const totalAssignments = assignments.length;
        const completedAssignments = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED).length;
        const failedAssignments = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.VENDOR_FAILED).length;
        const acceptanceRate = totalAssignments > 0
            ? ((completedAssignments + failedAssignments) / totalAssignments) * 100
            : 0;
        const completionRate = totalAssignments > 0
            ? (completedAssignments / totalAssignments) * 100
            : 0;
        const completedAssignmentsWithTime = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED && a.createdAt && a.updatedAt);
        let totalCompletionTime = 0;
        let validCompletionCount = 0;
        for (const assignment of completedAssignmentsWithTime) {
            const completionTime = assignment.updatedAt.getTime() - assignment.createdAt.getTime();
            totalCompletionTime += completionTime;
            validCompletionCount++;
        }
        const averageCompletionTime = validCompletionCount > 0
            ? (totalCompletionTime / validCompletionCount) / (1000 * 60 * 60)
            : 0;
        const currentWorkload = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.VENDOR_ASSIGNED || a.status === assignment_entity_2.AssignmentStatus.VENDOR_IN_PROGRESS).length;
        const utilizationRate = vendor.maxConcurrentJobs > 0
            ? (currentWorkload / vendor.maxConcurrentJobs) * 100
            : 0;
        const performanceTrend = this.calculatePerformanceTrend(assignments);
        return {
            vendorId,
            vendorName: vendor.companyName,
            totalAssignments,
            completedAssignments,
            failedAssignments,
            averageCompletionTime,
            acceptanceRate,
            completionRate,
            currentWorkload,
            maxCapacity: vendor.maxConcurrentJobs,
            utilizationRate,
            rating: vendor.averageRating,
            lastActivity: assignments.length > 0 ? assignments[0].updatedAt : undefined,
            performanceTrend,
            specialties: vendor.specializations || [],
            serviceAreas: vendor.serviceAreas || [],
        };
    }
    calculatePerformanceTrend(assignments) {
        if (assignments.length < 10) {
            return 'STABLE';
        }
        const sortedAssignments = assignments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const recentAssignments = sortedAssignments.slice(0, Math.floor(assignments.length / 2));
        const olderAssignments = sortedAssignments.slice(Math.floor(assignments.length / 2));
        const recentCompletionRate = this.calculateCompletionRate(recentAssignments);
        const olderCompletionRate = this.calculateCompletionRate(olderAssignments);
        const difference = recentCompletionRate - olderCompletionRate;
        if (difference > 5) {
            return 'IMPROVING';
        }
        else if (difference < -5) {
            return 'DECLINING';
        }
        else {
            return 'STABLE';
        }
    }
    calculateCompletionRate(assignments) {
        if (assignments.length === 0)
            return 0;
        const completed = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED).length;
        return (completed / assignments.length) * 100;
    }
    async checkPerformanceThresholds(metrics) {
        const alerts = [];
        if (metrics.completionRate < 70) {
            alerts.push({
                vendorId: metrics.vendorId,
                type: 'LOW_COMPLETION_RATE',
                severity: metrics.completionRate < 50 ? 'HIGH' : 'MEDIUM',
                message: `Low completion rate: ${metrics.completionRate.toFixed(1)}%`,
                threshold: 70,
                currentValue: metrics.completionRate,
                timestamp: new Date(),
            });
        }
        const failureRate = metrics.totalAssignments > 0
            ? (metrics.failedAssignments / metrics.totalAssignments) * 100
            : 0;
        if (failureRate > 20) {
            alerts.push({
                vendorId: metrics.vendorId,
                type: 'HIGH_FAILURE_RATE',
                severity: failureRate > 35 ? 'HIGH' : 'MEDIUM',
                message: `High failure rate: ${failureRate.toFixed(1)}%`,
                threshold: 20,
                currentValue: failureRate,
                timestamp: new Date(),
            });
        }
        if (metrics.averageCompletionTime > 48) {
            alerts.push({
                vendorId: metrics.vendorId,
                type: 'SLOW_RESPONSE',
                severity: metrics.averageCompletionTime > 72 ? 'HIGH' : 'MEDIUM',
                message: `Slow average completion time: ${metrics.averageCompletionTime.toFixed(1)} hours`,
                threshold: 48,
                currentValue: metrics.averageCompletionTime,
                timestamp: new Date(),
            });
        }
        if (metrics.utilizationRate > 90) {
            alerts.push({
                vendorId: metrics.vendorId,
                type: 'OVER_CAPACITY',
                severity: metrics.utilizationRate > 100 ? 'CRITICAL' : 'HIGH',
                message: `High capacity utilization: ${metrics.utilizationRate.toFixed(1)}%`,
                threshold: 90,
                currentValue: metrics.utilizationRate,
                timestamp: new Date(),
            });
        }
        for (const alert of alerts) {
            this.alerts.push(alert);
            this.logger.warn(`Performance alert for vendor ${metrics.vendorId}: ${alert.message}`);
        }
    }
    getVendorPerformance(vendorId) {
        return this.performanceCache.get(vendorId) || null;
    }
    getAllVendorPerformance() {
        return Array.from(this.performanceCache.values());
    }
    getTopPerformingVendors(limit = 10) {
        return Array.from(this.performanceCache.values())
            .sort((a, b) => b.completionRate - a.completionRate)
            .slice(0, limit);
    }
    getVendorsNeedingAttention() {
        return Array.from(this.performanceCache.values())
            .filter(vendor => vendor.completionRate < 70 ||
            vendor.utilizationRate > 90 ||
            vendor.performanceTrend === 'DECLINING');
    }
    getPerformanceAlerts(vendorId) {
        if (vendorId) {
            return this.alerts.filter(alert => alert.vendorId === vendorId);
        }
        return this.alerts;
    }
    async generatePerformanceReport() {
        try {
            const allPerformance = this.getAllVendorPerformance();
            const report = {
                generatedAt: new Date(),
                summary: {
                    totalVendors: allPerformance.length,
                    activeVendors: allPerformance.filter(v => v.currentWorkload > 0).length,
                    averageCompletionRate: allPerformance.reduce((sum, v) => sum + v.completionRate, 0) / allPerformance.length,
                    averageUtilizationRate: allPerformance.reduce((sum, v) => sum + v.utilizationRate, 0) / allPerformance.length,
                },
                topPerformers: this.getTopPerformingVendors(5),
                vendorsNeedingAttention: this.getVendorsNeedingAttention().slice(0, 10),
                activeAlerts: this.alerts.filter(a => a.timestamp > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)),
                performanceBySpecialty: this.analyzePerformanceBySpecialty(allPerformance),
            };
            this.logger.info('Performance report generated');
            return report;
        }
        catch (error) {
            this.logger.error('Failed to generate performance report:', error);
            throw error;
        }
    }
    analyzePerformanceBySpecialty(performanceData) {
        const specialtyStats = new Map();
        for (const vendor of performanceData) {
            for (const specialty of vendor.specialties) {
                if (!specialtyStats.has(specialty)) {
                    specialtyStats.set(specialty, {
                        vendors: 0,
                        totalAssignments: 0,
                        averageCompletionRate: 0,
                        averageCompletionTime: 0,
                    });
                }
                const stats = specialtyStats.get(specialty);
                stats.vendors++;
                stats.totalAssignments += vendor.totalAssignments;
                stats.averageCompletionRate += vendor.completionRate;
                stats.averageCompletionTime += vendor.averageCompletionTime;
            }
        }
        for (const [specialty, stats] of specialtyStats.entries()) {
            stats.averageCompletionRate /= stats.vendors;
            stats.averageCompletionTime /= stats.vendors;
        }
        return Object.fromEntries(specialtyStats);
    }
    async cleanupOldAlerts() {
        try {
            const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            this.alerts = this.alerts.filter(alert => alert.timestamp > oneWeekAgo);
            this.logger.debug(`Cleaned up old alerts. Current alerts: ${this.alerts.length}`);
        }
        catch (error) {
            this.logger.error('Failed to cleanup old alerts:', error);
        }
    }
};
exports.VendorPerformanceTrackerService = VendorPerformanceTrackerService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPerformanceTrackerService.prototype, "updateAllVendorPerformance", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPerformanceTrackerService.prototype, "generatePerformanceReport", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_WEEK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorPerformanceTrackerService.prototype, "cleanupOldAlerts", null);
exports.VendorPerformanceTrackerService = VendorPerformanceTrackerService = VendorPerformanceTrackerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(1, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], VendorPerformanceTrackerService);
//# sourceMappingURL=vendor-performance-tracker.service.js.map