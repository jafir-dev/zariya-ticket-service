import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VendorMetricsService } from '../src/monitoring/vendor-metrics.service';
import { VendorAlertService } from '../src/monitoring/vendor-alert.service';
import { VendorPerformanceTrackerService } from '../src/monitoring/vendor-performance-tracker.service';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { VendorProfile } from '../src/entities/vendor-profile.entity';
import { AssignmentStatus } from '../src/entities/assignment.entity';

describe('Vendor Monitoring System Tests', () => {
  let metricsService: VendorMetricsService;
  let alertService: VendorAlertService;
  let performanceTracker: VendorPerformanceTrackerService;
  let assignmentRepository: Repository<TicketAssignment>;
  let vendorRepository: Repository<VendorProfile>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VendorMetricsService,
        VendorAlertService,
        VendorPerformanceTrackerService,
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            query: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VendorProfile),
          useValue: {
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            query: jest.fn(),
          },
        },
      ],
    }).compile();

    metricsService = module.get<VendorMetricsService>(VendorMetricsService);
    alertService = module.get<VendorAlertService>(VendorAlertService);
    performanceTracker = module.get<VendorPerformanceTrackerService>(VendorPerformanceTrackerService);
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    vendorRepository = module.get<Repository<VendorProfile>>(getRepositoryToken(VendorProfile));
  });

  describe('VendorMetricsService', () => {
    it('should initialize metrics on module init', async () => {
      const mockVendorStats = [
        { approvalStatus: 'APPROVED', count: '10' },
        { approvalStatus: 'PENDING', count: '5' },
      ];

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockVendorStats),
      };

      (vendorRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      await metricsService.onModuleInit();

      expect(vendorRepository.createQueryBuilder).toHaveBeenCalledWith('vendor');
    });

    it('should update vendor metrics correctly', async () => {
      const mockVendorStats = [
        { approvalStatus: 'APPROVED', count: '15' },
        { approvalStatus: 'PENDING', count: '3' },
        { approvalStatus: 'REJECTED', count: '2' },
      ];

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockVendorStats),
      };

      (vendorRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      await (metricsService as any).updateVendorMetrics();

      const metrics = metricsService.getMetrics();
      expect(metrics.vendorRegistrations.approved).toBe(15);
      expect(metrics.vendorRegistrations.pending).toBe(3);
      expect(metrics.vendorRegistrations.rejected).toBe(2);
      expect(metrics.vendorRegistrations.total).toBe(20);
    });

    it('should handle metrics update failures gracefully', async () => {
      (vendorRepository.createQueryBuilder as jest.Mock).mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await expect((metricsService as any).updateVendorMetrics()).rejects.toThrow('Database connection failed');
    });

    it('should provide system health status', async () => {
      (vendorRepository.query as jest.Mock).mockResolvedValue([{ '1': 1 }]);

      const health = await metricsService.getSystemHealth();

      expect(health.status).toBe('HEALTHY');
      expect(health.database).toBe('CONNECTED');
    });

    it('should detect unhealthy system when metrics are stale', async () => {
      // Set metrics to be very old
      (metricsService as any).metrics.system.lastUpdate = new Date(Date.now() - 20 * 60 * 1000); // 20 minutes ago

      const health = await metricsService.getSystemHealth();

      expect(health.status).toBe('DEGRADED');
      expect(health.metrics.isFresh).toBe(false);
    });
  });

  describe('VendorAlertService', () => {
    it('should send alerts when enabled', async () => {
      const alertPayload = {
        type: 'TEST_ALERT',
        severity: 'MEDIUM' as const,
        title: 'Test Alert',
        message: 'This is a test alert',
        timestamp: new Date(),
        source: 'vendor-system' as const,
      };

      // Mock sendToChannel to not actually send
      jest.spyOn(alertService as any, 'sendToChannel').mockResolvedValue(undefined);

      await alertService.sendAlert(alertPayload);

      expect(alertService.getActiveAlerts().length).toBe(1);
      expect(alertService.getAlertHistory().length).toBe(1);
    });

    it('should skip alerts when disabled', async () => {
      alertService.updateConfig({ enabled: false });

      const alertPayload = {
        type: 'TEST_ALERT',
        severity: 'MEDIUM' as const,
        title: 'Test Alert',
        message: 'This is a test alert',
        timestamp: new Date(),
        source: 'vendor-system' as const,
      };

      await alertService.sendAlert(alertPayload);

      expect(alertService.getActiveAlerts().length).toBe(0);
    });

    it('should send vendor assignment timeout alerts', async () => {
      jest.spyOn(alertService, 'sendAlert').mockResolvedValue(undefined);

      await alertService.alertVendorAssignmentTimeout('vendor-1', 'assignment-1', 36);

      expect(alertService.sendAlert).toHaveBeenCalledWith(expect.objectContaining({
        type: 'VENDOR_ASSIGNMENT_TIMEOUT',
        severity: 'HIGH',
        title: 'Vendor Assignment Timeout',
      }));
    });

    it('should send low completion rate alerts', async () => {
      jest.spyOn(alertService, 'sendAlert').mockResolvedValue(undefined);

      await alertService.alertLowCompletionRate(45, 20);

      expect(alertService.sendAlert).toHaveBeenCalledWith(expect.objectContaining({
        type: 'LOW_COMPLETION_RATE',
        severity: 'HIGH',
        title: 'Low Vendor Completion Rate',
      }));
    });

    it('should resolve active alerts', async () => {
      const alertPayload = {
        type: 'TEST_ALERT',
        severity: 'MEDIUM' as const,
        title: 'Test Alert',
        message: 'This is a test alert',
        timestamp: new Date(),
        source: 'vendor-system' as const,
      };

      jest.spyOn(alertService as any, 'sendToChannel').mockResolvedValue(undefined);
      await alertService.sendAlert(alertPayload);

      expect(alertService.getActiveAlerts().length).toBe(1);

      const alertId = Array.from((alertService as any).activeAlerts.keys())[0];
      await alertService.resolveAlert(alertId);

      expect(alertService.getActiveAlerts().length).toBe(0);
    });

    it('should update alert configuration', () => {
      const newConfig = {
        enabled: false,
        severity: 'HIGH' as const,
        channels: ['EMAIL'] as const,
        thresholds: {
          vendorResponseTime: 12,
          assignmentCompletionRate: 80,
          systemErrorRate: 3,
          databaseConnectionPool: 70,
        },
      };

      alertService.updateConfig(newConfig);

      const config = alertService.getConfig();
      expect(config.enabled).toBe(false);
      expect(config.severity).toBe('HIGH');
      expect(config.thresholds.vendorResponseTime).toBe(12);
    });
  });

  describe('VendorPerformanceTrackerService', () => {
    it('should calculate vendor performance metrics', async () => {
      const mockVendor = {
        userId: 'vendor-1',
        companyName: 'Test Vendor',
        approvalStatus: 'APPROVED',
        maxConcurrentJobs: 5,
        specializations: ['PLUMBING'],
        serviceAreas: ['Downtown'],
      };

      const mockAssignments = [
        {
          id: 'assignment-1',
          vendorId: 'vendor-1',
          assignmentType: 'VENDOR',
          status: AssignmentStatus.VENDOR_COMPLETED,
          createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
          updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
        },
        {
          id: 'assignment-2',
          vendorId: 'vendor-1',
          assignmentType: 'VENDOR',
          status: AssignmentStatus.VENDOR_IN_PROGRESS,
          createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
          updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        },
      ];

      (vendorRepository.findOne as jest.Mock).mockResolvedValue(mockVendor);
      (assignmentRepository.find as jest.Mock).mockResolvedValue(mockAssignments);

      const performance = await performanceTracker.calculateVendorPerformance('vendor-1');

      expect(performance.vendorId).toBe('vendor-1');
      expect(performance.vendorName).toBe('Test Vendor');
      expect(performance.totalAssignments).toBe(2);
      expect(performance.completedAssignments).toBe(1);
      expect(performance.currentWorkload).toBe(1);
      expect(performance.utilizationRate).toBe(20); // 1/5 * 100
      expect(performance.completionRate).toBe(50); // 1/2 * 100
    });

    it('should identify top performing vendors', async () => {
      const mockPerformances = [
        { vendorId: 'vendor-1', completionRate: 95, totalAssignments: 20 },
        { vendorId: 'vendor-2', completionRate: 88, totalAssignments: 15 },
        { vendorId: 'vendor-3', completionRate: 92, totalAssignments: 25 },
      ];

      jest.spyOn(performanceTracker, 'getAllVendorPerformance').mockReturnValue(mockPerformances as any);

      const topVendors = performanceTracker.getTopPerformingVendors(2);

      expect(topVendors).toHaveLength(2);
      expect(topVendors[0].vendorId).toBe('vendor-1'); // 95% completion rate
      expect(topVendors[1].vendorId).toBe('vendor-3'); // 92% completion rate
    });

    it('should identify vendors needing attention', async () => {
      const mockPerformances = [
        { vendorId: 'vendor-1', completionRate: 65, utilizationRate: 85, performanceTrend: 'STABLE' as const },
        { vendorId: 'vendor-2', completionRate: 85, utilizationRate: 95, performanceTrend: 'IMPROVING' as const },
        { vendorId: 'vendor-3', completionRate: 75, utilizationRate: 75, performanceTrend: 'DECLINING' as const },
      ];

      jest.spyOn(performanceTracker, 'getAllVendorPerformance').mockReturnValue(mockPerformances as any);

      const vendorsNeedingAttention = performanceTracker.getVendorsNeedingAttention();

      expect(vendorsNeedingAttention).toHaveLength(2);
      expect(vendorsNeedingAttention.find(v => v.vendorId === 'vendor-1')).toBeDefined(); // Low completion rate
      expect(vendorsNeedingAttention.find(v => v.vendorId === 'vendor-2')).toBeDefined(); // High utilization
      expect(vendorsNeedingAttention.find(v => v.vendorId === 'vendor-3')).toBeDefined(); // Declining trend
    });

    it('should detect performance trends correctly', () => {
      const assignments = [
        // Recent assignments (good performance)
        { status: AssignmentStatus.VENDOR_COMPLETED, createdAt: new Date() },
        { status: AssignmentStatus.VENDOR_COMPLETED, createdAt: new Date() },
        { status: AssignmentStatus.VENDOR_COMPLETED, createdAt: new Date() },
        // Older assignments (poor performance)
        { status: AssignmentStatus.VENDOR_FAILED, createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        { status: AssignmentStatus.VENDOR_FAILED, createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      ];

      const trend = (performanceTracker as any).calculatePerformanceTrend(assignments);

      expect(trend).toBe('IMPROVING');
    });

    it('should check performance thresholds and generate alerts', async () => {
      const mockMetrics = {
        vendorId: 'vendor-1',
        completionRate: 45, // Below 70% threshold
        utilizationRate: 95, // Above 90% threshold
        totalAssignments: 20,
        failedAssignments: 8,
        averageCompletionTime: 60, // Above 48 hours threshold
      };

      await (performanceTracker as any).checkPerformanceThresholds(mockMetrics);

      const alerts = performanceTracker.getPerformanceAlerts('vendor-1');

      expect(alerts.length).toBeGreaterThan(0);
      expect(alerts.some(a => a.type === 'LOW_COMPLETION_RATE')).toBe(true);
      expect(alerts.some(a => a.type === 'OVER_CAPACITY')).toBe(true);
      expect(alerts.some(a => a.type === 'SLOW_RESPONSE')).toBe(true);
    });

    it('should generate performance reports', async () => {
      const mockPerformances = [
        {
          vendorId: 'vendor-1',
          completionRate: 85,
          utilizationRate: 70,
          currentWorkload: 3,
          totalAssignments: 20,
          specialties: ['PLUMBING'],
        },
        {
          vendorId: 'vendor-2',
          completionRate: 92,
          utilizationRate: 80,
          currentWorkload: 2,
          totalAssignments: 15,
          specialties: ['ELECTRICAL'],
        },
      ];

      jest.spyOn(performanceTracker, 'getAllVendorPerformance').mockReturnValue(mockPerformances as any);
      jest.spyOn(performanceTracker, 'getTopPerformingVendors').mockReturnValue(mockPerformances as any);
      jest.spyOn(performanceTracker, 'getVendorsNeedingAttention').mockReturnValue([]);
      jest.spyOn(performanceTracker, 'getPerformanceAlerts').mockReturnValue([]);

      const report = await performanceTracker.generatePerformanceReport();

      expect(report.summary.totalVendors).toBe(2);
      expect(report.summary.averageCompletionRate).toBe(88.5); // (85 + 92) / 2
      expect(report.topPerformers).toHaveLength(2);
      expect(report.performanceBySpecialty).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    it('should handle monitoring service integration', async () => {
      // Mock database operations
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { approvalStatus: 'APPROVED', count: '10' },
          { status: 'VENDOR_COMPLETED', count: '8' },
        ]),
        getCount: jest.fn().mockResolvedValue(10),
      };

      (vendorRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      // Test metrics update
      await (metricsService as any).updateAllMetrics();

      const metrics = metricsService.getMetrics();
      expect(metrics.vendorRegistrations.approved).toBe(10);
      expect(metrics.assignments.completed).toBe(8);
    });

    it('should handle alert escalation properly', async () => {
      const criticalAlert = {
        type: 'CRITICAL_SYSTEM_FAILURE',
        severity: 'CRITICAL' as const,
        title: 'Critical System Failure',
        message: 'System is experiencing critical issues',
        timestamp: new Date(),
        source: 'system-health' as const,
      };

      const mediumAlert = {
        type: 'LOW_COMPLETION_RATE',
        severity: 'MEDIUM' as const,
        title: 'Low Completion Rate',
        message: 'Vendor completion rate is below threshold',
        timestamp: new Date(),
        source: 'vendor-system' as const,
      };

      jest.spyOn(alertService as any, 'sendToChannel').mockResolvedValue(undefined);

      await alertService.sendAlert(criticalAlert);
      await alertService.sendAlert(mediumAlert);

      const alerts = alertService.getActiveAlerts();
      expect(alerts).toHaveLength(2);

      const criticalAlertObj = alerts.find(a => a.type === 'CRITICAL_SYSTEM_FAILURE');
      expect(criticalAlertObj).toBeDefined();
      expect(criticalAlertObj!.severity).toBe('CRITICAL');
    });
  });
});