import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

export interface AlertConfig {
  enabled: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  channels: ('EMAIL' | 'SMS' | 'SLACK' | 'PAGERDUTY')[];
  thresholds: {
    vendorResponseTime: number; // hours
    assignmentCompletionRate: number; // percentage
    systemErrorRate: number; // percentage
    databaseConnectionPool: number; // percentage
  };
}

export interface AlertPayload {
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  message: string;
  details?: any;
  timestamp: Date;
  source: 'vendor-system' | 'assignment-system' | 'notification-system' | 'system-health';
}

@Injectable()
export class VendorAlertService {
  private readonly logger = new Logger(VendorAlertService.name);
  private activeAlerts = new Map<string, AlertPayload>();
  private alertHistory: AlertPayload[] = [];

  private readonly config: AlertConfig = {
    enabled: true,
    severity: 'MEDIUM',
    channels: ['EMAIL', 'SLACK'],
    thresholds: {
      vendorResponseTime: 24, // 24 hours
      assignmentCompletionRate: 70, // 70%
      systemErrorRate: 5, // 5%
      databaseConnectionPool: 80, // 80%
    },
  };

  constructor() {
    this.logger.log('Vendor alert service initialized');
  }

  async sendAlert(payload: AlertPayload): Promise<void> {
    if (!this.config.enabled) {
      this.logger.debug('Alerting is disabled, skipping alert:', payload);
      return;
    }

    try {
      // Store alert in active alerts
      const alertId = `${payload.type}_${Date.now()}`;
      this.activeAlerts.set(alertId, payload);
      this.alertHistory.push(payload);

      // Send to configured channels
      await Promise.all(
        this.config.channels.map(channel => this.sendToChannel(channel, payload))
      );

      this.logger.warn(`Alert sent: ${payload.title} - ${payload.message}`);
    } catch (error) {
      this.logger.error('Failed to send alert:', error);
      // Don't throw - we don't want alert failures to break the system
    }
  }

  private async sendToChannel(channel: string, payload: AlertPayload): Promise<void> {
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
    } catch (error) {
      this.logger.error(`Failed to send alert to ${channel}:`, error);
    }
  }

  private async sendEmailAlert(payload: AlertPayload): Promise<void> {
    // TODO: Implement email alert integration
    this.logger.debug(`Email alert would be sent for: ${payload.title}`);

    // Mock implementation - in production, integrate with SendGrid or similar
    // Example:
    // await this.emailService.send({
    //   to: 'alerts@example.com',
    //   subject: `[${payload.severity}] ${payload.title}`,
    //   html: this.generateEmailTemplate(payload),
    // });
  }

  private async sendSmsAlert(payload: AlertPayload): Promise<void> {
    // Only send SMS for HIGH and CRITICAL alerts
    if (payload.severity !== 'HIGH' && payload.severity !== 'CRITICAL') {
      return;
    }

    // TODO: Implement SMS alert integration
    this.logger.debug(`SMS alert would be sent for: ${payload.title}`);

    // Mock implementation - in production, integrate with Twilio or similar
    // Example:
    // await this.smsService.send({
    //   to: '+1234567890',
    //   message: `[${payload.severity}] ${payload.title}: ${payload.message}`,
    // });
  }

  private async sendSlackAlert(payload: AlertPayload): Promise<void> {
    // TODO: Implement Slack alert integration
    this.logger.debug(`Slack alert would be sent for: ${payload.title}`);

    // Mock implementation - in production, integrate with Slack webhook
    // Example:
    // await this.slackService.send({
    //   webhook: process.env.SLACK_WEBHOOK_URL,
    //   message: {
    //     text: payload.title,
    //     attachments: [{
    //       color: this.getSeverityColor(payload.severity),
    //       fields: [
    //         { title: 'Severity', value: payload.severity, short: true },
    //         { title: 'Message', value: payload.message, short: false },
    //         { title: 'Source', value: payload.source, short: true },
    //         { title: 'Time', value: payload.timestamp.toISOString(), short: true },
    //       ],
    //     }],
    //   },
    // });
  }

  private async sendPagerDutyAlert(payload: AlertPayload): Promise<void> {
    // Only send to PagerDuty for CRITICAL alerts
    if (payload.severity !== 'CRITICAL') {
      return;
    }

    // TODO: Implement PagerDuty integration
    this.logger.debug(`PagerDuty alert would be sent for: ${payload.title}`);

    // Mock implementation - in production, integrate with PagerDuty API
    // Example:
    // await this.pagerDutyService.createIncident({
    //   serviceId: process.env.PAGERDUTY_SERVICE_ID,
    //   title: payload.title,
    //   description: payload.message,
    //   severity: this.mapSeverityToPagerDuty(payload.severity),
    // });
  }

  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'CRITICAL':
        return 'danger';
      case 'HIGH':
        return 'warning';
      case 'MEDIUM':
        return '#FFA500'; // orange
      case 'LOW':
        return 'good';
      default:
        return '#808080'; // gray
    }
  }

  // Pre-defined alert templates for common scenarios
  async alertVendorAssignmentTimeout(vendorId: string, assignmentId: string, hoursElapsed: number): Promise<void> {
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

  async alertLowCompletionRate(completionRate: number, totalAssignments: number): Promise<void> {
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

  async alertSystemErrorRateExceeded(errorRate: number, totalRequests: number): Promise<void> {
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

  async alertDatabaseConnectionPoolHigh(usagePercentage: number): Promise<void> {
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

  async alertVendorRegistrationAnomaly(registrationCount: number, timeWindow: string): Promise<void> {
    await this.sendAlert({
      type: 'VENDOR_REGISTRATION_ANOMALY',
      severity: registrationCount > 200 ? 'CRITICAL' : 'HIGH',
      title: 'Vendor Registration Anomaly',
      message: `Unusual vendor registration activity: ${registrationCount} registrations in ${timeWindow}`,
      details: {
        registrationCount,
        timeWindow,
        expectedNormalRate: registrationCount / 10, // Assume 10x normal rate
      },
      timestamp: new Date(),
      source: 'vendor-system',
    });
  }

  async alertNotificationDeliveryFailure(notificationType: string, failureCount: number): Promise<void> {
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

  // Alert management methods
  getActiveAlerts(): AlertPayload[] {
    return Array.from(this.activeAlerts.values());
  }

  getAlertHistory(limit: number = 100): AlertPayload[] {
    return this.alertHistory.slice(-limit);
  }

  async resolveAlert(alertId: string): Promise<void> {
    if (this.activeAlerts.has(alertId)) {
      const alert = this.activeAlerts.get(alertId);
      this.activeAlerts.delete(alertId);

      this.logger.log(`Alert resolved: ${alert?.title}`);

      // TODO: Send resolution notification
      // await this.sendAlertResolutionNotification(alert);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupOldAlerts(): Promise<void> {
    try {
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      // Remove resolved alerts older than one week
      this.alertHistory = this.alertHistory.filter(alert =>
        alert.timestamp > oneWeekAgo
      );

      // Auto-resolve alerts older than 24 hours (if they're still active)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      for (const [alertId, alert] of this.activeAlerts.entries()) {
        if (alert.timestamp < oneDayAgo) {
          await this.resolveAlert(alertId);
        }
      }

      this.logger.debug(`Alert cleanup completed. Active: ${this.activeAlerts.size}, History: ${this.alertHistory.length}`);
    } catch (error) {
      this.logger.error('Alert cleanup failed:', error);
    }
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async checkAlertThresholds(): Promise<void> {
    try {
      // This would integrate with your metrics service to check thresholds
      // For now, we'll log that this check is happening
      this.logger.debug('Checking alert thresholds...');

      // TODO: Implement actual threshold checking based on metrics
      // Example:
      // const metrics = await this.metricsService.getMetrics();
      //
      // if (metrics.performance.completionRate < this.config.thresholds.assignmentCompletionRate) {
      //   await this.alertLowCompletionRate(
      //     metrics.performance.completionRate,
      //     metrics.assignments.total
      //   );
      // }
    } catch (error) {
      this.logger.error('Threshold check failed:', error);
    }
  }

  updateConfig(config: Partial<AlertConfig>): void {
    this.config = { ...this.config, ...config };
    this.logger.log('Alert configuration updated:', this.config);
  }

  getConfig(): AlertConfig {
    return { ...this.config };
  }
}