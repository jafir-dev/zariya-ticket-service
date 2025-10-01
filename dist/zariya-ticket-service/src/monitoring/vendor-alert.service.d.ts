export interface AlertConfig {
    enabled: boolean;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    channels: ('EMAIL' | 'SMS' | 'SLACK' | 'PAGERDUTY')[];
    thresholds: {
        vendorResponseTime: number;
        assignmentCompletionRate: number;
        systemErrorRate: number;
        databaseConnectionPool: number;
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
export declare class VendorAlertService {
    private readonly logger;
    private activeAlerts;
    private alertHistory;
    private readonly config;
    constructor();
    sendAlert(payload: AlertPayload): Promise<void>;
    private sendToChannel;
    private sendEmailAlert;
    private sendSmsAlert;
    private sendSlackAlert;
    private sendPagerDutyAlert;
    private getSeverityColor;
    alertVendorAssignmentTimeout(vendorId: string, assignmentId: string, hoursElapsed: number): Promise<void>;
    alertLowCompletionRate(completionRate: number, totalAssignments: number): Promise<void>;
    alertSystemErrorRateExceeded(errorRate: number, totalRequests: number): Promise<void>;
    alertDatabaseConnectionPoolHigh(usagePercentage: number): Promise<void>;
    alertVendorRegistrationAnomaly(registrationCount: number, timeWindow: string): Promise<void>;
    alertNotificationDeliveryFailure(notificationType: string, failureCount: number): Promise<void>;
    getActiveAlerts(): AlertPayload[];
    getAlertHistory(limit?: number): AlertPayload[];
    resolveAlert(alertId: string): Promise<void>;
    cleanupOldAlerts(): Promise<void>;
    checkAlertThresholds(): Promise<void>;
    updateConfig(config: Partial<AlertConfig>): void;
    getConfig(): AlertConfig;
}
