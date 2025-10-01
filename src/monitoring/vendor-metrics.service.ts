import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { VendorApprovalStatus } from '../entities/vendor-profile.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class VendorMetricsService implements OnModuleInit {
  private readonly logger = new Logger(VendorMetricsService.name);
  private metrics = {
    vendorRegistrations: { total: 0, pending: 0, approved: 0, rejected: 0 },
    assignments: { total: 0, assigned: 0, inProgress: 0, completed: 0, failed: 0 },
    performance: { avgCompletionTime: 0, acceptanceRate: 0, completionRate: 0 },
    system: { lastUpdate: new Date(), healthy: true }
  };

  constructor(
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(VendorProfile)
    private readonly vendorProfileRepository: Repository<VendorProfile>,
  ) {}

  async onModuleInit() {
    await this.initializeMetrics();
    this.logger.log('Vendor metrics service initialized');
  }

  private async initializeMetrics() {
    try {
      await this.updateVendorMetrics();
      await this.updateAssignmentMetrics();
      await this.updatePerformanceMetrics();
      this.metrics.system.lastUpdate = new Date();
      this.logger.log('Initial metrics collection completed');
    } catch (error) {
      this.logger.error('Failed to initialize metrics:', error);
      this.metrics.system.healthy = false;
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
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
    } catch (error) {
      this.logger.error('Failed to update metrics:', error);
      this.metrics.system.healthy = false;

      // Trigger alert for monitoring failure
      await this.triggerMonitoringAlert('METRICS_UPDATE_FAILED', error);
    }
  }

  private async updateVendorMetrics() {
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
    } catch (error) {
      this.logger.error('Failed to update vendor metrics:', error);
      throw error;
    }
  }

  private async updateAssignmentMetrics() {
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
    } catch (error) {
      this.logger.error('Failed to update assignment metrics:', error);
      throw error;
    }
  }

  private async updatePerformanceMetrics() {
    try {
      // Calculate average completion time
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

      // Calculate acceptance and completion rates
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
    } catch (error) {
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

  getVendorPerformanceSummary(vendorId: string) {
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
          completed: AssignmentStatus.VENDOR_COMPLETED,
          inProgress: AssignmentStatus.VENDOR_IN_PROGRESS,
          failed: AssignmentStatus.VENDOR_FAILED,
        })
        .getRawOne();
  }

  async getSystemHealth() {
    try {
      // Check database connectivity
      await this.vendorProfileRepository.query('SELECT 1');

      // Check if recent metrics are fresh (within 10 minutes)
      const now = new Date();
      const lastUpdate = new Date(this.metrics.system.lastUpdate);
      const timeSinceUpdate = now.getTime() - lastUpdate.getTime();
      const isFresh = timeSinceUpdate < 10 * 60 * 1000; // 10 minutes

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
    } catch (error) {
      this.logger.error('Health check failed:', error);
      return {
        status: 'UNHEALTHY',
        database: 'DISCONNECTED',
        error: error.message,
        uptime: process.uptime(),
      };
    }
  }

  private async triggerMonitoringAlert(alertType: string, error: any) {
    // This would integrate with your alerting system (email, Slack, PagerDuty, etc.)
    this.logger.error(`Alert triggered: ${alertType}`, error);

    // TODO: Implement actual alert integration
    // For example:
    // await this.alertService.sendAlert({
    //   type: alertType,
    //   severity: 'HIGH',
    //   message: `Vendor monitoring alert: ${alertType}`,
    //   details: error,
    // });
  }

  @Cron(CronExpression.EVERY_HOUR)
  async checkForAnomalies() {
    try {
      // Check for unusual patterns
      await this.checkVendorRegistrationAnomalies();
      await this.checkAssignmentAnomalies();
      await this.checkPerformanceAnomalies();
    } catch (error) {
      this.logger.error('Anomaly detection failed:', error);
      await this.triggerMonitoringAlert('ANOMALY_DETECTION_FAILED', error);
    }
  }

  private async checkVendorRegistrationAnomalies() {
    // Check for unusual registration patterns
    const recentRegistrations = await this.vendorProfileRepository
      .createQueryBuilder('vendor')
      .where('vendor.createdAt > :date', {
        date: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      })
      .getCount();

    if (recentRegistrations > 100) { // Threshold for unusual activity
      await this.triggerMonitoringAlert('HIGH_VENDOR_REGISTRATION', {
        message: `Unusual vendor registration activity: ${recentRegistrations} registrations in 24 hours`,
        count: recentRegistrations,
      });
    }
  }

  private async checkAssignmentAnomalies() {
    // Check for unusual assignment patterns
    const recentAssignments = await this.assignmentRepository
      .createQueryBuilder('assignment')
      .where('assignment.createdAt > :date', {
        date: new Date(Date.now() - 60 * 60 * 1000) // Last hour
      })
      .andWhere('assignment.assignmentType = :type', { type: 'VENDOR' })
      .getCount();

    if (recentAssignments > 50) { // Threshold for unusual activity
      await this.triggerMonitoringAlert('HIGH_ASSIGNMENT_ACTIVITY', {
        message: `Unusual assignment activity: ${recentAssignments} assignments in 1 hour`,
        count: recentAssignments,
      });
    }
  }

  private async checkPerformanceAnomalies() {
    // Check for performance degradation
    if (this.metrics.performance.completionRate < 0.7) { // Less than 70% completion rate
      await this.triggerMonitoringAlert('LOW_COMPLETION_RATE', {
        message: `Low vendor completion rate detected: ${(this.metrics.performance.completionRate * 100).toFixed(1)}%`,
        rate: this.metrics.performance.completionRate,
      });
    }

    if (this.metrics.performance.acceptanceRate < 0.8) { // Less than 80% acceptance rate
      await this.triggerMonitoringAlert('LOW_ACCEPTANCE_RATE', {
        message: `Low vendor acceptance rate detected: ${(this.metrics.performance.acceptanceRate * 100).toFixed(1)}%`,
        rate: this.metrics.performance.acceptanceRate,
      });
    }
  }
}