import { VendorMetricsService } from '../monitoring/vendor-metrics.service';
import { VendorAlertService } from '../monitoring/vendor-alert.service';
export declare class VendorMonitoringController {
    private readonly metricsService;
    private readonly alertService;
    constructor(metricsService: VendorMetricsService, alertService: VendorAlertService);
    getSystemMetrics(): Promise<{
        success: boolean;
        data: {
            system: {
                uptime: number;
                memoryUsage: NodeJS.MemoryUsage;
                lastUpdate: Date;
                healthy: boolean;
            };
            vendorRegistrations: {
                total: number;
                pending: number;
                approved: number;
                rejected: number;
            };
            assignments: {
                total: number;
                assigned: number;
                inProgress: number;
                completed: number;
                failed: number;
            };
            performance: {
                avgCompletionTime: number;
                acceptanceRate: number;
                completionRate: number;
            };
        };
        timestamp: Date;
    }>;
    getSystemHealth(): Promise<{
        success: boolean;
        data: {
            status: string;
            database: string;
            metrics: {
                lastUpdate: Date;
                isFresh: boolean;
                age: number;
            };
            uptime: number;
            error?: undefined;
        } | {
            status: string;
            database: string;
            error: any;
            uptime: number;
            metrics?: undefined;
        };
        timestamp: Date;
    }>;
    getVendorPerformance(vendorId: string): Promise<{
        success: boolean;
        data: any;
        vendorId: string;
        timestamp: Date;
        error?: undefined;
    } | {
        success: boolean;
        error: string;
        vendorId: string;
        timestamp: Date;
        data?: undefined;
    }>;
    getActiveAlerts(): Promise<{
        success: boolean;
        data: import("../monitoring/vendor-alert.service").AlertPayload[];
        timestamp: Date;
    }>;
    getAlertHistory(limit?: string): Promise<{
        success: boolean;
        data: import("../monitoring/vendor-alert.service").AlertPayload[];
        timestamp: Date;
    }>;
    resolveAlert(alertId: string): Promise<{
        success: boolean;
        message: string;
        alertId: string;
        timestamp: Date;
        error?: undefined;
    } | {
        success: boolean;
        error: string;
        alertId: string;
        timestamp: Date;
        message?: undefined;
    }>;
    getAlertConfig(): Promise<{
        success: boolean;
        data: import("../monitoring/vendor-alert.service").AlertConfig;
        timestamp: Date;
    }>;
    getDashboardData(): Promise<{
        success: boolean;
        data: {
            metrics: {
                system: {
                    uptime: number;
                    memoryUsage: NodeJS.MemoryUsage;
                    lastUpdate: Date;
                    healthy: boolean;
                };
                vendorRegistrations: {
                    total: number;
                    pending: number;
                    approved: number;
                    rejected: number;
                };
                assignments: {
                    total: number;
                    assigned: number;
                    inProgress: number;
                    completed: number;
                    failed: number;
                };
                performance: {
                    avgCompletionTime: number;
                    acceptanceRate: number;
                    completionRate: number;
                };
            };
            health: {
                status: string;
                database: string;
                metrics: {
                    lastUpdate: Date;
                    isFresh: boolean;
                    age: number;
                };
                uptime: number;
                error?: undefined;
            } | {
                status: string;
                database: string;
                error: any;
                uptime: number;
                metrics?: undefined;
            };
            alerts: {
                active: number;
                critical: number;
                high: number;
                medium: number;
                low: number;
            };
            summary: {
                totalVendors: number;
                approvedVendors: number;
                pendingVendors: number;
                totalAssignments: number;
                completedAssignments: number;
                activeAssignments: number;
                completionRate: number;
                acceptanceRate: number;
                avgCompletionTime: number;
            };
        };
        timestamp: Date;
        error?: undefined;
    } | {
        success: boolean;
        error: string;
        timestamp: Date;
        data?: undefined;
    }>;
    exportMetrics(format?: string): Promise<{
        success: boolean;
        data: {
            system: {
                uptime: number;
                memoryUsage: NodeJS.MemoryUsage;
                lastUpdate: Date;
                healthy: boolean;
            };
            vendorRegistrations: {
                total: number;
                pending: number;
                approved: number;
                rejected: number;
            };
            assignments: {
                total: number;
                assigned: number;
                inProgress: number;
                completed: number;
                failed: number;
            };
            performance: {
                avgCompletionTime: number;
                acceptanceRate: number;
                completionRate: number;
            };
        };
        format: string;
        timestamp: Date;
        error?: undefined;
        requestedFormat?: undefined;
    } | {
        success: boolean;
        data: string;
        format: string;
        timestamp: Date;
        error?: undefined;
        requestedFormat?: undefined;
    } | {
        success: boolean;
        error: string;
        requestedFormat: string;
        timestamp: Date;
        data?: undefined;
        format?: undefined;
    } | {
        success: boolean;
        error: string;
        timestamp: Date;
        data?: undefined;
        format?: undefined;
        requestedFormat?: undefined;
    }>;
    private convertMetricsToCsv;
}
