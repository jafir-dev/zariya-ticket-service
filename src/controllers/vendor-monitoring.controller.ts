import { Controller, Get, Query, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { VendorMetricsService } from '../monitoring/vendor-metrics.service';
import { VendorAlertService } from '../monitoring/vendor-alert.service';

@ApiTags('vendor-monitoring')
@Controller('api/vendor-monitoring')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class VendorMonitoringController {
  constructor(
    private readonly metricsService: VendorMetricsService,
    private readonly alertService: VendorAlertService,
  ) {}

  @Get('metrics')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get comprehensive vendor system metrics' })
  @ApiResponse({ status: 200, description: 'Vendor system metrics retrieved successfully' })
  async getSystemMetrics() {
    return {
      success: true,
      data: await this.metricsService.getMetrics(),
      timestamp: new Date(),
    };
  }

  @Get('health')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get vendor system health status' })
  @ApiResponse({ status: 200, description: 'System health status retrieved successfully' })
  async getSystemHealth() {
    const health = await this.metricsService.getSystemHealth();

    return {
      success: true,
      data: health,
      timestamp: new Date(),
    };
  }

  @Get('vendor-performance/:vendorId')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get performance summary for a specific vendor' })
  @ApiResponse({ status: 200, description: 'Vendor performance summary retrieved successfully' })
  async getVendorPerformance(@Param('vendorId') vendorId: string) {
    try {
      const performance = await this.metricsService.getVendorPerformanceSummary(vendorId);

      return {
        success: true,
        data: performance,
        vendorId,
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to retrieve vendor performance',
        vendorId,
        timestamp: new Date(),
      };
    }
  }

  @Get('alerts')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get active system alerts' })
  @ApiResponse({ status: 200, description: 'Active alerts retrieved successfully' })
  async getActiveAlerts() {
    return {
      success: true,
      data: this.alertService.getActiveAlerts(),
      timestamp: new Date(),
    };
  }

  @Get('alerts/history')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get alert history' })
  @ApiResponse({ status: 200, description: 'Alert history retrieved successfully' })
  async getAlertHistory(@Query('limit') limit?: string) {
    const historyLimit = limit ? parseInt(limit, 10) : 100;

    return {
      success: true,
      data: this.alertService.getAlertHistory(historyLimit),
      timestamp: new Date(),
    };
  }

  @Get('alerts/:alertId/resolve')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Resolve an active alert' })
  @ApiResponse({ status: 200, description: 'Alert resolved successfully' })
  async resolveAlert(@Param('alertId') alertId: string) {
    try {
      await this.alertService.resolveAlert(alertId);

      return {
        success: true,
        message: 'Alert resolved successfully',
        alertId,
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to resolve alert',
        alertId,
        timestamp: new Date(),
      };
    }
  }

  @Get('config')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get alert configuration' })
  @ApiResponse({ status: 200, description: 'Alert configuration retrieved successfully' })
  async getAlertConfig() {
    return {
      success: true,
      data: this.alertService.getConfig(),
      timestamp: new Date(),
    };
  }

  @Get('dashboard')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get comprehensive dashboard data' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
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
    } catch (error) {
      return {
        success: false,
        error: 'Failed to retrieve dashboard data',
        timestamp: new Date(),
      };
    }
  }

  @Get('export/metrics')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Export metrics data' })
  @ApiResponse({ status: 200, description: 'Metrics data exported successfully' })
  async exportMetrics(@Query('format') format: string = 'json') {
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
          // Convert metrics to CSV format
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
    } catch (error) {
      return {
        success: false,
        error: 'Failed to export metrics',
        timestamp: new Date(),
      };
    }
  }

  private convertMetricsToCsv(metrics: any): string {
    const csvRows = [];

    // Add headers
    csvRows.push('Category,Metric,Value,Timestamp');

    // Add vendor metrics
    const vendorMetrics = metrics.vendorRegistrations;
    Object.entries(vendorMetrics).forEach(([key, value]) => {
      csvRows.push(`Vendors,${key},${value},${new Date().toISOString()}`);
    });

    // Add assignment metrics
    const assignmentMetrics = metrics.assignments;
    Object.entries(assignmentMetrics).forEach(([key, value]) => {
      csvRows.push(`Assignments,${key},${value},${new Date().toISOString()}`);
    });

    // Add performance metrics
    const performanceMetrics = metrics.performance;
    Object.entries(performanceMetrics).forEach(([key, value]) => {
      csvRows.push(`Performance,${key},${value},${new Date().toISOString()}`);
    });

    return csvRows.join('\n');
  }
}