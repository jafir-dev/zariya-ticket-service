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
export declare class InvoiceMonitoringService {
    private readonly logger;
    private metrics;
    private alerts;
    private generationTimes;
    constructor();
    trackInvoiceGeneration(startTime: number, invoice: Invoice): Promise<void>;
    trackPayment(invoice: Invoice, receipt: Receipt): Promise<void>;
    trackFailedGeneration(ticketId: string, error: Error): Promise<void>;
    trackPdfDownload(invoiceId: string, userId: string, role: string): Promise<void>;
    getMetrics(): InvoiceMetrics;
    getAlerts(limit?: number): MonitoringAlert[];
    getHealthStatus(): {
        status: 'HEALTHY' | 'WARNING' | 'ERROR';
        checks: Record<string, any>;
        uptime: number;
    };
    private createAlert;
    private calculateAverageGenerationTime;
    private updateMetrics;
    private getUserDownloadCount;
    private generateAlertId;
    private sendToExternalMonitoring;
    private startPeriodicChecks;
    private performHealthCheck;
    private getLastUpdateTime;
}
