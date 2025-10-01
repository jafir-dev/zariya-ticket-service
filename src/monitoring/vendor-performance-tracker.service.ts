import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

export interface VendorPerformanceMetrics {
  vendorId: string;
  vendorName: string;
  totalAssignments: number;
  completedAssignments: number;
  failedAssignments: number;
  averageCompletionTime: number; // in hours
  acceptanceRate: number; // percentage
  completionRate: number; // percentage
  currentWorkload: number;
  maxCapacity: number;
  utilizationRate: number; // percentage
  rating?: number;
  lastActivity?: Date;
  performanceTrend: 'IMPROVING' | 'STABLE' | 'DECLINING';
  specialties: string[];
  serviceAreas: string[];
}

export interface PerformanceAlert {
  vendorId: string;
  type: 'LOW_COMPLETION_RATE' | 'HIGH_FAILURE_RATE' | 'SLOW_RESPONSE' | 'OVER_CAPACITY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  threshold: number;
  currentValue: number;
  timestamp: Date;
}

@Injectable()
export class VendorPerformanceTrackerService implements OnModuleInit {
  private readonly logger = new Logger(VendorPerformanceTrackerService.name);
  private performanceCache = new Map<string, VendorPerformanceMetrics>();
  private alerts: PerformanceAlert[] = [];

  constructor(
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(VendorProfile)
    private readonly vendorProfileRepository: Repository<VendorProfile>,
  ) {}

  async onModuleInit() {
    await this.initializePerformanceTracking();
    this.logger.log('Vendor performance tracker initialized');
  }

  private async initializePerformanceTracking() {
    try {
      await this.updateAllVendorPerformance();
      this.logger.log('Initial performance tracking completed');
    } catch (error) {
      this.logger.error('Failed to initialize performance tracking:', error);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async updateAllVendorPerformance(): Promise<void> {
    try {
      const vendors = await this.vendorProfileRepository.find({
        where: { approvalStatus: 'APPROVED' as any },
      });

      for (const vendor of vendors) {
        try {
          const metrics = await this.calculateVendorPerformance(vendor.id);
          this.performanceCache.set(vendor.id, metrics);
          await this.checkPerformanceThresholds(metrics);
        } catch (error) {
          this.logger.error(`Failed to calculate performance for vendor ${vendor.id}:`, error);
        }
      }

      this.logger.debug(`Updated performance for ${vendors.length} vendors`);
    } catch (error) {
      this.logger.error('Failed to update vendor performance:', error);
    }
  }

  async calculateVendorPerformance(vendorId: string): Promise<VendorPerformanceMetrics> {
    // Get vendor profile
    const vendor = await this.vendorProfileRepository.findOne({
      where: { userId: vendorId },
    });

    if (!vendor) {
      throw new Error(`Vendor not found: ${vendorId}`);
    }

    // Get all assignments for this vendor
    const assignments = await this.assignmentRepository.find({
      where: {
        vendorId,
        assignmentType: 'VENDOR',
      },
      order: { createdAt: 'DESC' },
    });

    // Calculate basic metrics
    const totalAssignments = assignments.length;
    const completedAssignments = assignments.filter(
      a => a.status === AssignmentStatus.VENDOR_COMPLETED
    ).length;
    const failedAssignments = assignments.filter(
      a => a.status === AssignmentStatus.VENDOR_FAILED
    ).length;

    // Calculate rates
    const acceptanceRate = totalAssignments > 0
      ? ((completedAssignments + failedAssignments) / totalAssignments) * 100
      : 0;

    const completionRate = totalAssignments > 0
      ? (completedAssignments / totalAssignments) * 100
      : 0;

    // Calculate average completion time
    const completedAssignmentsWithTime = assignments.filter(
      a => a.status === AssignmentStatus.VENDOR_COMPLETED && a.createdAt && a.updatedAt
    );

    let totalCompletionTime = 0;
    let validCompletionCount = 0;

    for (const assignment of completedAssignmentsWithTime) {
      const completionTime = assignment.updatedAt.getTime() - assignment.createdAt.getTime();
      totalCompletionTime += completionTime;
      validCompletionCount++;
    }

    const averageCompletionTime = validCompletionCount > 0
      ? (totalCompletionTime / validCompletionCount) / (1000 * 60 * 60) // Convert to hours
      : 0;

    // Calculate current workload and utilization
    const currentWorkload = assignments.filter(
      a => a.status === AssignmentStatus.VENDOR_ASSIGNED || a.status === AssignmentStatus.VENDOR_IN_PROGRESS
    ).length;

    const utilizationRate = vendor.maxConcurrentJobs > 0
      ? (currentWorkload / vendor.maxConcurrentJobs) * 100
      : 0;

    // Determine performance trend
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

  private calculatePerformanceTrend(assignments: TicketAssignment[]): 'IMPROVING' | 'STABLE' | 'DECLINING' {
    if (assignments.length < 10) {
      return 'STABLE';
    }

    // Sort assignments by date (newest first)
    const sortedAssignments = assignments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // Split into recent and older assignments
    const recentAssignments = sortedAssignments.slice(0, Math.floor(assignments.length / 2));
    const olderAssignments = sortedAssignments.slice(Math.floor(assignments.length / 2));

    // Calculate completion rates for both periods
    const recentCompletionRate = this.calculateCompletionRate(recentAssignments);
    const olderCompletionRate = this.calculateCompletionRate(olderAssignments);

    const difference = recentCompletionRate - olderCompletionRate;

    if (difference > 5) {
      return 'IMPROVING';
    } else if (difference < -5) {
      return 'DECLINING';
    } else {
      return 'STABLE';
    }
  }

  private calculateCompletionRate(assignments: TicketAssignment[]): number {
    if (assignments.length === 0) return 0;

    const completed = assignments.filter(a => a.status === AssignmentStatus.VENDOR_COMPLETED).length;
    return (completed / assignments.length) * 100;
  }

  private async checkPerformanceThresholds(metrics: VendorPerformanceMetrics): Promise<void> {
    const alerts: PerformanceAlert[] = [];

    // Check completion rate threshold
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

    // Check failure rate threshold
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

    // Check response time threshold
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

    // Check capacity utilization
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

    // Add alerts to the system
    for (const alert of alerts) {
      this.alerts.push(alert);
      this.logger.warn(`Performance alert for vendor ${metrics.vendorId}: ${alert.message}`);
    }
  }

  getVendorPerformance(vendorId: string): VendorPerformanceMetrics | null {
    return this.performanceCache.get(vendorId) || null;
  }

  getAllVendorPerformance(): VendorPerformanceMetrics[] {
    return Array.from(this.performanceCache.values());
  }

  getTopPerformingVendors(limit: number = 10): VendorPerformanceMetrics[] {
    return Array.from(this.performanceCache.values())
      .sort((a, b) => b.completionRate - a.completionRate)
      .slice(0, limit);
  }

  getVendorsNeedingAttention(): VendorPerformanceMetrics[] {
    return Array.from(this.performanceCache.values())
      .filter(vendor =>
        vendor.completionRate < 70 ||
        vendor.utilizationRate > 90 ||
        vendor.performanceTrend === 'DECLINING'
      );
  }

  getPerformanceAlerts(vendorId?: string): PerformanceAlert[] {
    if (vendorId) {
      return this.alerts.filter(alert => alert.vendorId === vendorId);
    }
    return this.alerts;
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async generatePerformanceReport(): Promise<any> {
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
    } catch (error) {
      this.logger.error('Failed to generate performance report:', error);
      throw error;
    }
  }

  private analyzePerformanceBySpecialty(performanceData: VendorPerformanceMetrics[]): any {
    const specialtyStats = new Map<string, {
      vendors: number;
      totalAssignments: number;
      averageCompletionRate: number;
      averageCompletionTime: number;
    }>();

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

        const stats = specialtyStats.get(specialty)!;
        stats.vendors++;
        stats.totalAssignments += vendor.totalAssignments;
        stats.averageCompletionRate += vendor.completionRate;
        stats.averageCompletionTime += vendor.averageCompletionTime;
      }
    }

    // Calculate averages
    for (const [specialty, stats] of specialtyStats.entries()) {
      stats.averageCompletionRate /= stats.vendors;
      stats.averageCompletionTime /= stats.vendors;
    }

    return Object.fromEntries(specialtyStats);
  }

  @Cron(CronExpression.EVERY_WEEK)
  async cleanupOldAlerts(): Promise<void> {
    try {
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      this.alerts = this.alerts.filter(alert => alert.timestamp > oneWeekAgo);

      this.logger.debug(`Cleaned up old alerts. Current alerts: ${this.alerts.length}`);
    } catch (error) {
      this.logger.error('Failed to cleanup old alerts:', error);
    }
  }
}