import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { TenantPreferenceService } from '../services/tenant-preference.service';
import { TenantPreference, NotificationCategory, NotificationType } from '../entities/tenant-preference.entity';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { RolesGuard } from '../guards/roles.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@Controller('tenant/preferences')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TENANT)
export class TenantPreferenceController {
  constructor(private readonly tenantPreferenceService: TenantPreferenceService) {}

  @Get()
  async getPreferences(@Request() req): Promise<TenantPreference[]> {
    return await this.tenantPreferenceService.getTenantPreferences(req.user.userId);
  }

  @Get('summary')
  async getNotificationSummary(@Request() req) {
    return await this.tenantPreferenceService.getTenantNotificationSummary(req.user.userId);
  }

  @Get('category/:category')
  async getPreferenceByCategory(
    @Param('category') category: NotificationCategory,
    @Request() req,
  ): Promise<TenantPreference | null> {
    return await this.tenantPreferenceService.getPreferenceForCategory(
      req.user.userId,
      category,
    );
  }

  @Post('category/:category/enable')
  async enableNotificationCategory(
    @Param('category') category: NotificationCategory,
    @Request() req,
  ): Promise<void> {
    await this.tenantPreferenceService.enableNotificationCategory(
      req.user.userId,
      category,
    );
  }

  @Post('category/:category/disable')
  async disableNotificationCategory(
    @Param('category') category: NotificationCategory,
    @Request() req,
  ): Promise<void> {
    await this.tenantPreferenceService.disableNotificationCategory(
      req.user.userId,
      category,
    );
  }

  @Put('category/:category')
  async updatePreference(
    @Param('category') category: NotificationCategory,
    @Body() updates: {
      enabledChannels?: NotificationType[];
      isEnabled?: boolean;
      emailFrequency?: 'immediate' | 'daily' | 'weekly';
      languagePreference?: string;
      timezone?: string;
    },
    @Request() req,
  ): Promise<TenantPreference> {
    return await this.tenantPreferenceService.updatePreference(
      req.user.userId,
      category,
      updates,
    );
  }

  @Post('batch')
  async batchUpdatePreferences(
    @Body() preferences: Array<{
      category: NotificationCategory;
      enabledChannels: NotificationType[];
      isEnabled: boolean;
      emailFrequency?: 'immediate' | 'daily' | 'weekly';
    }>,
    @Request() req,
  ): Promise<TenantPreference[]> {
    return await this.tenantPreferenceService.batchUpdatePreferences(
      req.user.userId,
      preferences,
    );
  }

  @Post('defaults')
  async createDefaultPreferences(@Request() req): Promise<TenantPreference[]> {
    return await this.tenantPreferenceService.createDefaultPreferences(req.user.userId);
  }

  @Get('check/:category/:channel')
  async shouldSendNotification(
    @Param('category') category: NotificationCategory,
    @Param('channel') channel: NotificationType,
    @Request() req,
  ): Promise<{ shouldSend: boolean }> {
    const shouldSend = await this.tenantPreferenceService.shouldSendNotification(
      req.user.userId,
      category,
      channel,
    );
    return { shouldSend };
  }

  @Get('channels/:category')
  async getEnabledChannels(
    @Param('category') category: NotificationCategory,
    @Request() req,
  ): Promise<{ channels: NotificationType[] }> {
    const channels = await this.tenantPreferenceService.getEnabledChannels(
      req.user.userId,
      category,
    );
    return { channels };
  }
}