import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan } from 'typeorm';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorRating, RatingSource, RatingStatus } from '../entities/vendor-rating.entity';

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
    syncInterval: number; // in minutes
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

@Injectable()
export class VendorMobileService {
  private readonly logger = new Logger(VendorMobileService.name);
  private readonly connectedDevices = new Map<string, MobileDeviceInfo>();

  constructor(
    @InjectRepository(VendorProfile)
    private readonly vendorRepository: Repository<VendorProfile>,
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(VendorRating)
    private readonly ratingRepository: Repository<VendorRating>,
  ) {}

  async registerDevice(vendorId: string, deviceInfo: MobileDeviceInfo): Promise<{ success: boolean; message?: string }> {
    try {
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
      });

      if (!vendor) {
        return { success: false, message: 'Vendor not found' };
      }

      // Store device information
      this.connectedDevices.set(`${vendorId}_${deviceInfo.deviceId}`, {
        ...deviceInfo,
        lastActiveAt: new Date(),
      });

      // If push token is provided, register for push notifications
      if (deviceInfo.pushToken) {
        this.logger.log(`Push token registered for vendor ${vendorId}: ${deviceInfo.pushToken}`);
      }

      this.logger.log(`Device registered for vendor ${vendorId}`);
      return { success: true, message: 'Device registered successfully' };
    } catch (error) {
      this.logger.error('Failed to register device:', error);
      return { success: false, message: 'Failed to register device' };
    }
  }

  async unregisterDevice(vendorId: string, deviceId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const deviceKey = `${vendorId}_${deviceId}`;
      const deviceInfo = this.connectedDevices.get(deviceKey);

      if (deviceInfo) {
        // Unregister push notifications if token exists
        if (deviceInfo.pushToken) {
          this.logger.log(`Push token unregistered for device ${deviceId}`);
        }

        this.connectedDevices.delete(deviceKey);
        this.logger.log(`Device unregistered for vendor ${vendorId}`);
        return { success: true, message: 'Device unregistered successfully' };
      }

      return { success: false, message: 'Device not found' };
    } catch (error) {
      this.logger.error('Failed to unregister device:', error);
      return { success: false, message: 'Failed to unregister device' };
    }
  }

  async updateDeviceSettings(vendorId: string, deviceId: string, settings: MobileAppSettings): Promise<{ success: boolean; message?: string }> {
    try {
      const deviceKey = `${vendorId}_${deviceId}`;
      const deviceInfo = this.connectedDevices.get(deviceKey);

      if (!deviceInfo) {
        return { success: false, message: 'Device not found' };
      }

      // Store settings (in a real implementation, this would be saved to database)
      this.connectedDevices.set(deviceKey, {
        ...deviceInfo,
        lastActiveAt: new Date(),
      });

      this.logger.log(`Settings updated for device ${deviceId} of vendor ${vendorId}`);
      return { success: true, message: 'Settings updated successfully' };
    } catch (error) {
      this.logger.error('Failed to update device settings:', error);
      return { success: false, message: 'Failed to update settings' };
    }
  }

  async getMobileDashboard(vendorId: string): Promise<MobileDashboardData> {
    try {
      // Get vendor's assignments
      const assignments = await this.assignmentRepository.find({
        where: { vendorId },
        order: { createdAt: 'DESC' },
        take: 10,
      });

      const activeAssignments = assignments.filter(a =>
        ['ASSIGNED', 'IN_PROGRESS', 'ACCEPTED'].includes(a.status)
      ).length;

      const completedAssignments = assignments.filter(a =>
        a.status === 'VENDOR_COMPLETED'
      ).length;

      // Get vendor's ratings
      const ratings = await this.ratingRepository.find({
        where: { vendorId, status: RatingStatus.APPROVED },
        order: { createdAt: 'DESC' },
      });

      const averageRating = ratings.length > 0
        ? ratings.reduce((sum, r) => sum + r.overallRating, 0) / ratings.length
        : 0;

      const pendingRatings = ratings.filter(r => r.status === 'PENDING').length;

      // Get vendor profile for earnings info
      const vendor = await this.vendorRepository.findOne({
        where: { id: vendorId },
      });

      const totalEarnings = vendor?.totalRatings * 100 || 0; // Mock calculation

      // Build dashboard data
      const dashboardData: MobileDashboardData = {
        summary: {
          activeAssignments,
          completedAssignments,
          pendingRatings,
          averageRating: Math.round(averageRating * 100) / 100,
          totalEarnings,
        },
        recentAssignments: assignments.slice(0, 5).map(assignment => ({
          id: assignment.id,
          ticketTitle: `Ticket #${assignment.ticketId}`,
          status: assignment.status,
          assignedAt: assignment.createdAt,
        })),
        upcomingSchedule: assignments
          .filter(a => a.status === 'VENDOR_ASSIGNED' || a.status === 'VENDOR_IN_PROGRESS')
          .slice(0, 3)
          .map(assignment => ({
            id: assignment.id,
            ticketTitle: `Ticket #${assignment.ticketId}`,
            scheduledDate: assignment.createdAt,
            estimatedDuration: 60, // Mock value
          })),
        notifications: [], // Would fetch from notifications table
      };

      return dashboardData;
    } catch (error) {
      this.logger.error('Failed to get mobile dashboard:', error);
      throw error;
    }
  }

  async syncData(vendorId: string, lastSync: Date): Promise<{
    assignments: TicketAssignment[];
    ratings: VendorRating[];
    notifications: any[];
    hasMore: boolean;
  }> {
    try {
      // Get updated assignments since last sync
      const assignments = await this.assignmentRepository.find({
        where: {
          vendorId,
          updatedAt: MoreThan(lastSync),
        },
      });

      // Get updated ratings since last sync
      const ratings = await this.ratingRepository.find({
        where: {
          vendorId,
          updatedAt: MoreThan(lastSync),
        },
      });

      // Get new notifications
      const notifications = []; // Would fetch from notifications table

      return {
        assignments,
        ratings,
        notifications,
        hasMore: false, // Implement pagination if needed
      };
    } catch (error) {
      this.logger.error('Failed to sync data:', error);
      throw error;
    }
  }

  async sendPushNotification(vendorId: string, notification: {
    title: string;
    message: string;
    type: string;
    data?: any;
  }): Promise<{ success: boolean; sentCount: number }> {
    try {
      // Find all connected devices for this vendor
      const deviceTokens: string[] = [];
      for (const [deviceKey, deviceInfo] of this.connectedDevices) {
        if (deviceKey.startsWith(vendorId) && deviceInfo.pushToken) {
          deviceTokens.push(deviceInfo.pushToken);
        }
      }

      if (deviceTokens.length === 0) {
        return { success: true, sentCount: 0 };
      }

      // Send push notifications (mock implementation)
      const results = await Promise.allSettled(
        deviceTokens.map(async token => {
          this.logger.log(`Would send push notification to ${token}: ${notification.title} - ${notification.message}`);
          return { success: true };
        })
      );

      const sentCount = results.filter(r => r.status === 'fulfilled').length;
      this.logger.log(`Push notification sent to ${sentCount}/${deviceTokens.length} devices for vendor ${vendorId}`);

      return { success: true, sentCount };
    } catch (error) {
      this.logger.error('Failed to send push notification:', error);
      return { success: false, sentCount: 0 };
    }
  }

  async getVendorActivity(vendorId: string, period: 'day' | 'week' | 'month' = 'week'): Promise<{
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
  }> {
    try {
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
      }

      // Mock data - in real implementation, this would query the database
      const assignments = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        return {
          date: date.toISOString().split('T')[0],
          count: Math.floor(Math.random() * 5) + 1,
          completed: Math.floor(Math.random() * 3),
        };
      });

      const ratings = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        return {
          date: date.toISOString().split('T')[0],
          averageRating: Math.random() * 2 + 3, // 3-5
          count: Math.floor(Math.random() * 3),
        };
      });

      const earnings = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        return {
          date: date.toISOString().split('T')[0],
          amount: Math.random() * 500 + 100, // $100-600
        };
      });

      return { assignments, ratings, earnings };
    } catch (error) {
      this.logger.error('Failed to get vendor activity:', error);
      throw error;
    }
  }

  async trackMobileUsage(vendorId: string, deviceId: string, action: string, metadata?: any): Promise<void> {
    try {
      const deviceKey = `${vendorId}_${deviceId}`;
      const deviceInfo = this.connectedDevices.get(deviceKey);

      if (deviceInfo) {
        // Update last active time
        this.connectedDevices.set(deviceKey, {
          ...deviceInfo,
          lastActiveAt: new Date(),
        });
      }

      this.logger.debug(`Mobile action tracked: ${action} for vendor ${vendorId}`, metadata);
    } catch (error) {
      this.logger.error('Failed to track mobile usage:', error);
    }
  }

  getConnectedDevices(vendorId?: string): MobileDeviceInfo[] {
    const devices: MobileDeviceInfo[] = [];
    for (const [deviceKey, deviceInfo] of this.connectedDevices) {
      if (!vendorId || deviceKey.startsWith(vendorId)) {
        devices.push(deviceInfo);
      }
    }
    return devices;
  }

  async cleanupInactiveDevices(): Promise<void> {
    try {
      const cutoffTime = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
      const devicesToRemove: string[] = [];

      for (const [deviceKey, deviceInfo] of this.connectedDevices) {
        if (deviceInfo.lastActiveAt < cutoffTime) {
          devicesToRemove.push(deviceKey);
        }
      }

      for (const deviceKey of devicesToRemove) {
        const deviceInfo = this.connectedDevices.get(deviceKey);
        if (deviceInfo?.pushToken) {
          this.logger.log(`Unregistering push token for inactive device: ${deviceInfo.pushToken}`);
        }
        this.connectedDevices.delete(deviceKey);
      }

      if (devicesToRemove.length > 0) {
        this.logger.log(`Cleaned up ${devicesToRemove.length} inactive devices`);
      }
    } catch (error) {
      this.logger.error('Failed to cleanup inactive devices:', error);
    }
  }
}