import { User } from './user.entity';
export declare enum NotificationType {
    EMAIL = "email",
    SMS = "sms",
    PUSH = "push",
    IN_APP = "in_app"
}
export declare enum NotificationCategory {
    INVOICE_GENERATED = "invoice_generated",
    INVOICE_OVERDUE = "invoice_overdue",
    PAYMENT_RECEIVED = "payment_received",
    TICKET_UPDATED = "ticket_updated",
    MAINTENANCE_SCHEDULED = "maintenance_scheduled"
}
export declare class TenantPreference {
    id: string;
    tenantId: string;
    tenant: User;
    notificationCategory: NotificationCategory;
    enabledChannels: NotificationType[];
    isEnabled: boolean;
    emailFrequency: 'immediate' | 'daily' | 'weekly';
    languagePreference: string;
    timezone: string;
    createdAt: Date;
    updatedAt: Date;
    updatedBy: string;
}
