import { Controller, Post, Get, Put, Delete, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiQuery } from '@nestjs/swagger';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { VendorMobileService, MobileDeviceInfo, MobileAppSettings, MobileDashboardData } from '../services/vendor-mobile.service';

@ApiTags('vendor-mobile')
@Controller('api/vendor-mobile')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class VendorMobileController {
  constructor(private readonly mobileService: VendorMobileService) {}

  @Post('register-device')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Register a mobile device for push notifications' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      deviceId: { type: 'string', example: 'ios-device-123' },
      platform: { type: 'string', enum: ['ios', 'android'], example: 'ios' },
      appVersion: { type: 'string', example: '1.0.0' },
      pushToken: { type: 'string', example: 'expo-push-token-123' },
    },
  }})
  @ApiResponse({ status: 201, description: 'Device registered successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async registerDevice(
    @Req() req: any,
    @Body() deviceInfo: MobileDeviceInfo
  ): Promise<{ success: boolean; message?: string }> {
    const vendorId = req.user.userId;
    return await this.mobileService.registerDevice(vendorId, deviceInfo);
  }

  @Delete('unregister-device/:deviceId')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Unregister a mobile device' })
  @ApiResponse({ status: 200, description: 'Device unregistered successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async unregisterDevice(
    @Req() req: any,
    @Param('deviceId') deviceId: string
  ): Promise<{ success: boolean; message?: string }> {
    const vendorId = req.user.userId;
    return await this.mobileService.unregisterDevice(vendorId, deviceId);
  }

  @Put('settings/:deviceId')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Update mobile app settings' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      enablePushNotifications: { type: 'boolean', example: true },
      enableLocationServices: { type: 'boolean', example: true },
      enableBackgroundSync: { type: 'boolean', example: true },
      notificationPreferences: {
        type: 'object',
        properties: {
          newAssignments: { type: 'boolean' },
          assignmentUpdates: { type: 'boolean' },
          ratingNotifications: { type: 'boolean' },
          paymentNotifications: { type: 'boolean' },
          systemNotifications: { type: 'boolean' },
        },
      },
      syncSettings: {
        type: 'object',
        properties: {
          autoSync: { type: 'boolean' },
          syncInterval: { type: 'number' },
          syncOnWifiOnly: { type: 'boolean' },
        },
      },
    },
  }})
  @ApiResponse({ status: 200, description: 'Settings updated successfully' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  async updateDeviceSettings(
    @Req() req: any,
    @Param('deviceId') deviceId: string,
    @Body() settings: MobileAppSettings
  ): Promise<{ success: boolean; message?: string }> {
    const vendorId = req.user.userId;
    return await this.mobileService.updateDeviceSettings(vendorId, deviceId, settings);
  }

  @Get('dashboard')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Get mobile dashboard data' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getDashboard(@Req() req: any): Promise<{
    success: boolean;
    data?: MobileDashboardData;
    error?: string;
  }> {
    try {
      const vendorId = req.user.userId;
      const dashboard = await this.mobileService.getMobileDashboard(vendorId);
      return {
        success: true,
        data: dashboard,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('sync')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Sync data since last sync' })
  @ApiQuery({ name: 'lastSync', required: true, type: 'string', example: '2024-01-01T00:00:00.000Z' })
  @ApiResponse({ status: 200, description: 'Data synced successfully' })
  async syncData(
    @Req() req: any,
    @Query('lastSync') lastSync: string
  ): Promise<{
    success: boolean;
    data?: {
      assignments: any[];
      ratings: any[];
      notifications: any[];
      hasMore: boolean;
    };
    error?: string;
  }> {
    try {
      const vendorId = req.user.userId;
      const lastSyncDate = new Date(lastSync);
      const syncData = await this.mobileService.syncData(vendorId, lastSyncDate);
      return {
        success: true,
        data: syncData,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Post('track-usage')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Track mobile app usage' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      deviceId: { type: 'string', example: 'ios-device-123' },
      action: { type: 'string', example: 'assignment_accepted' },
      metadata: { type: 'object', example: { assignmentId: '123', duration: 5000 } },
    },
  }})
  @ApiResponse({ status: 200, description: 'Usage tracked successfully' })
  async trackUsage(
    @Req() req: any,
    @Body() body: { deviceId: string; action: string; metadata?: any }
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const vendorId = req.user.userId;
      await this.mobileService.trackMobileUsage(vendorId, body.deviceId, body.action, body.metadata);
      return {
        success: true,
        message: 'Usage tracked successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('activity')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Get vendor activity data' })
  @ApiQuery({ name: 'period', required: false, enum: ['day', 'week', 'month'], example: 'week' })
  @ApiResponse({ status: 200, description: 'Activity data retrieved successfully' })
  async getActivity(
    @Req() req: any,
    @Query('period') period: 'day' | 'week' | 'month' = 'week'
  ): Promise<{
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
  }> {
    try {
      const vendorId = req.user.userId;
      const activity = await this.mobileService.getVendorActivity(vendorId, period);
      return {
        success: true,
        data: activity,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Post('test-notification')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Send test push notification' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      title: { type: 'string', example: 'Test Notification' },
      message: { type: 'string', example: 'This is a test notification' },
    },
  }})
  @ApiResponse({ status: 200, description: 'Test notification sent successfully' })
  async sendTestNotification(
    @Req() req: any,
    @Body() body: { title: string; message: string }
  ): Promise<{ success: boolean; sentCount: number; message?: string }> {
    try {
      const vendorId = req.user.userId;
      const result = await this.mobileService.sendPushNotification(vendorId, {
        title: body.title,
        message: body.message,
        type: 'test',
      });

      return {
        success: result.success,
        sentCount: result.sentCount,
        message: `Notification sent to ${result.sentCount} devices`,
      };
    } catch (error) {
      return {
        success: false,
        sentCount: 0,
        error: error.message,
      };
    }
  }

  @Get('devices')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Get vendor registered devices' })
  @ApiResponse({ status: 200, description: 'Devices retrieved successfully' })
  async getDevices(@Req() req: any): Promise<{
    success: boolean;
    data?: MobileDeviceInfo[];
    error?: string;
  }> {
    try {
      const vendorId = req.user.userId;
      const devices = this.mobileService.getConnectedDevices(vendorId);
      return {
        success: true,
        data: devices,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Admin endpoints
  @Get('admin/connected-devices')
  @Roles(UserRole.FMC_HEAD, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get all connected devices (admin)' })
  @ApiResponse({ status: 200, description: 'Devices retrieved successfully' })
  async getAllConnectedDevices(): Promise<{
    success: boolean;
    data?: MobileDeviceInfo[];
    error?: string;
  }> {
    try {
      const devices = this.mobileService.getConnectedDevices();
      return {
        success: true,
        data: devices,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('admin/mobile-stats')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get mobile app usage statistics (admin)' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getMobileStats(): Promise<{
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
  }> {
    try {
      const devices = this.mobileService.getConnectedDevices();
      const totalDevices = devices.length;

      // Calculate platform distribution
      const platformCounts = devices.reduce((acc, device) => {
        acc[device.platform] = (acc[device.platform] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const activeDevices = devices.filter(d =>
        d.lastActiveAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      ).length;

      const pushEnabledDevices = devices.filter(d => d.pushToken).length;

      // Mock activity metrics
      const stats = {
        totalDevices,
        activeDevices,
        platformDistribution: {
          ios: platformCounts.ios || 0,
          android: platformCounts.android || 0,
        },
        averageAppVersion: '1.0.0', // Would calculate from actual versions
        pushEnabledDevices,
        dailyActiveUsers: Math.floor(activeDevices * 0.8),
        weeklyActiveUsers: activeDevices,
        monthlyActiveUsers: totalDevices,
      };

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Post('admin/cleanup-inactive-devices')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Clean up inactive devices (admin)' })
  @ApiResponse({ status: 200, description: 'Cleanup completed successfully' })
  async cleanupInactiveDevices(): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      await this.mobileService.cleanupInactiveDevices();
      return {
        success: true,
        message: 'Inactive devices cleaned up successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}