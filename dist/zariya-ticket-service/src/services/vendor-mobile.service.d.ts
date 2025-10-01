import { Repository } from 'typeorm';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorRating } from '../entities/vendor-rating.entity';
export interface MobileDeviceInfo {
    deviceId: string;
    platform: 'ios' | 'android';
    appVersion: string;
    pushToken?: string;
    lastActiveAt: Date;
}
export interface MobileAppSettings {
    enablePushNotifications: boolean;
    enableLocationServices: boolean;
    enableBackgroundSync: boolean;
    notificationPreferences: {
        newAssignments: boolean;
        assignmentUpdates: boolean;
        ratingNotifications: boolean;
        paymentNotifications: boolean;
        systemNotifications: boolean;
    };
    syncSettings: {
        autoSync: boolean;
        syncInterval: number;
        syncOnWifiOnly: boolean;
    };
}
export interface MobileDashboardData {
    summary: {
        activeAssignments: number;
        completedAssignments: number;
        pendingRatings: number;
        averageRating: number;
        totalEarnings: number;
    };
    recentAssignments: Array<{
        id: string;
        ticketTitle: string;
        status: string;
        assignedAt: Date;
        dueDate?: Date;
        location?: string;
    }>;
    upcomingSchedule: Array<{
        id: string;
        ticketTitle: string;
        scheduledDate: Date;
        location?: string;
        estimatedDuration: number;
    }>;
    notifications: Array<{
        id: string;
        type: string;
        title: string;
        message: string;
        timestamp: Date;
        read: boolean;
        actionRequired: boolean;
    }>;
}
export declare class VendorMobileService {
    private readonly vendorRepository;
    private readonly assignmentRepository;
    private readonly ratingRepository;
    private readonly logger;
    private readonly connectedDevices;
    constructor(vendorRepository: Repository<VendorProfile>, assignmentRepository: Repository<TicketAssignment>, ratingRepository: Repository<VendorRating>);
    registerDevice(vendorId: string, deviceInfo: MobileDeviceInfo): Promise<{
        success: boolean;
        message?: string;
    }>;
    unregisterDevice(vendorId: string, deviceId: string): Promise<{
        success: boolean;
        message?: string;
    }>;
    updateDeviceSettings(vendorId: string, deviceId: string, settings: MobileAppSettings): Promise<{
        success: boolean;
        message?: string;
    }>;
    getMobileDashboard(vendorId: string): Promise<MobileDashboardData>;
    syncData(vendorId: string, lastSync: Date): Promise<{
        assignments: TicketAssignment[];
        ratings: VendorRating[];
        notifications: any[];
        hasMore: boolean;
    }>;
    sendPushNotification(vendorId: string, notification: {
        title: string;
        message: string;
        type: string;
        data?: any;
    }): Promise<{
        success: boolean;
        sentCount: number;
    }>;
    getVendorActivity(vendorId: string, period?: 'day' | 'week' | 'month'): Promise<{
        assignments: Array<{
            date: string;
            count: number;
            completed: number;
        }>;
        ratings: Array<{
            date: string;
            averageRating: number;
            count: number;
        }>;
        earnings: Array<{
            date: string;
            amount: number;
        }>;
    }>;
    trackMobileUsage(vendorId: string, deviceId: string, action: string, metadata?: any): Promise<void>;
    getConnectedDevices(vendorId?: string): MobileDeviceInfo[];
    cleanupInactiveDevices(): Promise<void>;
}
