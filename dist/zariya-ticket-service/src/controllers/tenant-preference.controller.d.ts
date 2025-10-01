import { TenantPreferenceService } from '../services/tenant-preference.service';
import { TenantPreference, NotificationCategory, NotificationType } from '../entities/tenant-preference.entity';
export declare class TenantPreferenceController {
    private readonly tenantPreferenceService;
    constructor(tenantPreferenceService: TenantPreferenceService);
    getPreferences(req: any): Promise<TenantPreference[]>;
    getNotificationSummary(req: any): Promise<any>;
    getPreferenceByCategory(category: NotificationCategory, req: any): Promise<TenantPreference | null>;
    enableNotificationCategory(category: NotificationCategory, req: any): Promise<void>;
    disableNotificationCategory(category: NotificationCategory, req: any): Promise<void>;
    updatePreference(category: NotificationCategory, updates: {
        enabledChannels?: NotificationType[];
        isEnabled?: boolean;
        emailFrequency?: 'immediate' | 'daily' | 'weekly';
        languagePreference?: string;
        timezone?: string;
    }, req: any): Promise<TenantPreference>;
    batchUpdatePreferences(preferences: Array<{
        category: NotificationCategory;
        enabledChannels: NotificationType[];
        isEnabled: boolean;
        emailFrequency?: 'immediate' | 'daily' | 'weekly';
    }>, req: any): Promise<TenantPreference[]>;
    createDefaultPreferences(req: any): Promise<TenantPreference[]>;
    shouldSendNotification(category: NotificationCategory, channel: NotificationType, req: any): Promise<{
        shouldSend: boolean;
    }>;
    getEnabledChannels(category: NotificationCategory, req: any): Promise<{
        channels: NotificationType[];
    }>;
}
