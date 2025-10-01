import { VendorMobileService, MobileDeviceInfo, MobileAppSettings, MobileDashboardData } from '../services/vendor-mobile.service';
export declare class VendorMobileController {
    private readonly mobileService;
    constructor(mobileService: VendorMobileService);
    registerDevice(req: any, deviceInfo: MobileDeviceInfo): Promise<{
        success: boolean;
        message?: string;
    }>;
    unregisterDevice(req: any, deviceId: string): Promise<{
        success: boolean;
        message?: string;
    }>;
    updateDeviceSettings(req: any, deviceId: string, settings: MobileAppSettings): Promise<{
        success: boolean;
        message?: string;
    }>;
    getDashboard(req: any): Promise<{
        success: boolean;
        data?: MobileDashboardData;
        error?: string;
    }>;
    syncData(req: any, lastSync: string): Promise<{
        success: boolean;
        data?: {
            assignments: any[];
            ratings: any[];
            notifications: any[];
            hasMore: boolean;
        };
        error?: string;
    }>;
    trackUsage(req: any, body: {
        deviceId: string;
        action: string;
        metadata?: any;
    }): Promise<{
        success: boolean;
        message?: string;
    }>;
    getActivity(req: any, period?: 'day' | 'week' | 'month'): Promise<{
        success: boolean;
        data?: {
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
        };
        error?: string;
    }>;
    sendTestNotification(req: any, body: {
        title: string;
        message: string;
    }): Promise<{
        success: boolean;
        sentCount: number;
        message?: string;
    }>;
    getDevices(req: any): Promise<{
        success: boolean;
        data?: MobileDeviceInfo[];
        error?: string;
    }>;
    getAllConnectedDevices(): Promise<{
        success: boolean;
        data?: MobileDeviceInfo[];
        error?: string;
    }>;
    getMobileStats(): Promise<{
        success: boolean;
        data?: {
            totalDevices: number;
            activeDevices: number;
            platformDistribution: {
                ios: number;
                android: number;
            };
            averageAppVersion: string;
            pushEnabledDevices: number;
            dailyActiveUsers: number;
            weeklyActiveUsers: number;
            monthlyActiveUsers: number;
        };
        error?: string;
    }>;
    cleanupInactiveDevices(): Promise<{
        success: boolean;
        message?: string;
        error?: string;
    }>;
}
