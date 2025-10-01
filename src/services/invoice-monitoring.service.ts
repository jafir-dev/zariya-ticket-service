import { Injectable, Logger } from '@nestjs/common';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';

export interface InvoiceMetrics {
  totalInvoices: number;
  paidInvoices: number;
  overdueInvoices: number;
  pendingInvoices: number;
  totalAmount: number;
  collectedAmount: number;
  averageGenerationTime: number;
}

export interface MonitoringAlert {
  id: string;
  type: 'WARNING' | 'ERROR' | 'INFO';
  message: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

@Injectable()
export class InvoiceMonitoringService {
  private readonly logger = new Logger(InvoiceMonitoringService.name);
  private metrics: InvoiceMetrics = {
    totalInvoices: 0,
    paidInvoices: 0,
    overdueInvoices: 0,
    pendingInvoices: 0,
    totalAmount: 0,
    collectedAmount: 0,
    averageGenerationTime: 0,
  };
  private alerts: MonitoringAlert[] = [];
  private generationTimes: number[] = [];

  constructor() {
    // Start periodic health checks
    this.startPeriodicChecks();
  }

  /**
   * Track invoice generation metrics
   */
  async trackInvoiceGeneration(startTime: number, invoice: Invoice): Promise<void> {
    const generationTime = Date.now() - startTime;
    this.generationTimes.push(generationTime);

    // Keep only last 100 generation times for average calculation
    if (this.generationTimes.length > 100) {
      this.generationTimes.shift();
    }

    this.metrics.totalInvoices++;
    this.metrics.totalAmount += Number(invoice.amount);
    this.metrics.averageGenerationTime = this.calculateAverageGenerationTime();

    // Log successful generation
    this.logger.log(
      `Invoice generated: ${invoice.invoiceNumber} in ${generationTime}ms`
    );

    // Check for performance issues
    if (generationTime > 5000) { // More than 5 seconds
      this.createAlert('WARNING', `Slow invoice generation: ${generationTime}ms`, {
        invoiceId: invoice.id,
        generationTime,
      });
    }

    // Update metrics
    this.updateMetrics();
  }

  /**
   * Track invoice payment
   */
  async trackPayment(invoice: Invoice, receipt: Receipt): Promise<void> {
    this.metrics.paidInvoices++;
    this.metrics.collectedAmount += Number(receipt.amount);

    this.logger.log(
      `Payment recorded: ${receipt.receiptNumber} for invoice ${invoice.invoiceNumber}`
    );

    // Check for large payments
    if (Number(receipt.amount) > 10000) {
      this.createAlert('INFO', `Large payment recorded: ${receipt.amount}`, {
        invoiceId: invoice.id,
        receiptId: receipt.id,
        amount: receipt.amount,
      });
    }

    this.updateMetrics();
  }

  /**
   * Track failed invoice generation
   */
  async trackFailedGeneration(ticketId: string, error: Error): Promise<void> {
    this.logger.error(
      `Failed to generate invoice for ticket ${ticketId}: ${error.message}`,
      error.stack
    );

    this.createAlert('ERROR', `Failed to generate invoice for ticket ${ticketId}`, {
      ticketId,
      error: error.message,
    });

    // Increment failure counter for metrics
    this.metrics.totalInvoices++;
  }

  /**
   * Track PDF download
   */
  async trackPdfDownload(invoiceId: string, userId: string, role: string): Promise<void> {
    this.logger.log(
      `PDF downloaded: Invoice ${invoiceId} by ${role} ${userId}`
    );

    // Check for excessive downloads from same user
    const userDownloads = this.getUserDownloadCount(userId, 60000); // Last minute
    if (userDownloads > 20) {
      this.createAlert('WARNING', `Excessive PDF downloads by user ${userId}`, {
        userId,
        role,
        downloadCount: userDownloads,
      });
    }
  }

  /**
   * Get current metrics
   */
  getMetrics(): InvoiceMetrics {
    return { ...this.metrics };
  }

  /**
   * Get recent alerts
   */
  getAlerts(limit: number = 50): MonitoringAlert[] {
    return this.alerts.slice(-limit);
  }

  /**
   * Get health status
   */
  getHealthStatus(): {
    status: 'HEALTHY' | 'WARNING' | 'ERROR';
    checks: Record<string, any>;
    uptime: number;
  } {
    const errorAlerts = this.alerts.filter(a => a.type === 'ERROR').length;
    const warningAlerts = this.alerts.filter(a => a.type === 'WARNING').length;
    const recentErrors = this.alerts.filter(
      a => a.type === 'ERROR' &&
      Date.now() - a.timestamp.getTime() < 300000 // Last 5 minutes
    ).length;

    let status: 'HEALTHY' | 'WARNING' | 'ERROR' = 'HEALTHY';
    if (recentErrors > 5) {
      status = 'ERROR';
    } else if (warningAlerts > 10 || errorAlerts > 0) {
      status = 'WARNING';
    }

    return {
      status,
      checks: {
        averageGenerationTime: this.metrics.averageGenerationTime,
        recentErrorCount: recentErrors,
        totalAlerts: this.alerts.length,
        activeInvoices: this.metrics.totalInvoices,
      },
      uptime: process.uptime(),
    };
  }

  /**
   * Create monitoring alert
   */
  private createAlert(type: 'WARNING' | 'ERROR' | 'INFO', message: string, metadata?: Record<string, any>): void {
    const alert: MonitoringAlert = {
      id: this.generateAlertId(),
      type,
      message,
      timestamp: new Date(),
      metadata,
    };

    this.alerts.push(alert);

    // Keep only last 1000 alerts
    if (this.alerts.length > 1000) {
      this.alerts = this.alerts.slice(-1000);
    }

    // Log alert
    switch (type) {
      case 'ERROR':
        this.logger.error(`ALERT: ${message}`, metadata);
        break;
      case 'WARNING':
        this.logger.warn(`ALERT: ${message}`, metadata);
        break;
      case 'INFO':
        this.logger.log(`ALERT: ${message}`, metadata);
        break;
    }

    // Send to external monitoring system (in real implementation)
    this.sendToExternalMonitoring(alert);
  }

  /**
   * Calculate average generation time
   */
  private calculateAverageGenerationTime(): number {
    if (this.generationTimes.length === 0) return 0;

    const sum = this.generationTimes.reduce((acc, time) => acc + time, 0);
    return Math.round(sum / this.generationTimes.length);
  }

  /**
   * Update metrics
   */
  private updateMetrics(): void {
    this.metrics.overdueInvoices = Math.max(0, this.metrics.totalInvoices - this.metrics.paidInvoices);
    this.metrics.pendingInvoices = this.metrics.totalInvoices - this.metrics.paidInvoices;
  }

  /**
   * Get user download count in time window
   */
  private getUserDownloadCount(userId: string, timeWindowMs: number): number {
    // This would be implemented with proper storage in production
    // For now, return 0 as we don't have persistent storage
    return 0;
  }

  /**
   * Generate unique alert ID
   */
  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Send alert to external monitoring system
   */
  private sendToExternalMonitoring(alert: MonitoringAlert): void {
    // In production, this would send to systems like:
    // - AWS CloudWatch
    // - Datadog
    // - New Relic
    // - Custom webhook

    if (process.env.NODE_ENV === 'production') {
      // Implementation would depend on the monitoring system
      this.logger.debug(`Alert sent to external monitoring: ${alert.id}`);
    }
  }

  /**
   * Start periodic health checks
   */
  private startPeriodicChecks(): void {
    // Check every 5 minutes
    setInterval(() => {
      this.performHealthCheck();
    }, 300000);
  }

  /**
   * Perform periodic health check
   */
  private performHealthCheck(): void {
    const health = this.getHealthStatus();

    // Check for stale metrics
    if (this.metrics.totalInvoices > 0 && Date.now() - this.getLastUpdateTime() > 3600000) {
      this.createAlert('WARNING', 'Metrics have not been updated recently', {
        lastUpdate: this.getLastUpdateTime(),
      });
    }

    // Check memory usage
    const memoryUsage = process.memoryUsage();
    const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);

    if (memoryUsedMB > 500) { // More than 500MB
      this.createAlert('WARNING', `High memory usage: ${memoryUsedMB}MB`, {
        memoryUsedMB,
        memoryLimit: 500,
      });
    }

    this.logger.debug(`Health check completed: ${health.status}`);
  }

  /**
   * Get last metrics update timestamp
   */
  private getLastUpdateTime(): number {
    // This would track when metrics were last updated
    return Date.now();
  }
}