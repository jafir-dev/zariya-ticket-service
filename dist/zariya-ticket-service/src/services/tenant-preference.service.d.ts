import { Repository } from 'typeorm';
import { TenantPreference, NotificationType, NotificationCategory } from '../entities/tenant-preference.entity';
import { User } from '../entities/user.entity';
export declare class TenantPreferenceService {
    private readonly preferenceRepository;
    private readonly userRepository;
    private readonly logger;
    constructor(preferenceRepository: Repository<TenantPreference>, userRepository: Repository<User>);
    getTenantPreferences(tenantId: string): Promise<TenantPreference[]>;
    getPreferenceForCategory(tenantId: string, category: NotificationCategory): Promise<TenantPreference | null>;
    createDefaultPreferences(tenantId: string): Promise<TenantPreference[]>;
    updatePreference(tenantId: string, category: NotificationCategory, updates: Partial<TenantPreference>): Promise<TenantPreference>;
    shouldSendNotification(tenantId: string, category: NotificationCategory, channel: NotificationType): Promise<boolean>;
    getEnabledChannels(tenantId: string, category: NotificationCategory): Promise<NotificationType[]>;
    disableNotificationCategory(tenantId: string, category: NotificationCategory): Promise<void>;
    enableNotificationCategory(tenantId: string, category: NotificationCategory): Promise<void>;
    batchUpdatePreferences(tenantId: string, categoryPreferences: Array<{
        category: NotificationCategory;
        enabledChannels: NotificationType[];
        isEnabled: boolean;
        emailFrequency?: 'immediate' | 'daily' | 'weekly';
    }>): Promise<TenantPreference[]>;
    getTenantNotificationSummary(tenantId: string): Promise<any>;
}
