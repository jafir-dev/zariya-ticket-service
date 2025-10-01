import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantPreference, NotificationType, NotificationCategory } from '../entities/tenant-preference.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class TenantPreferenceService {
  private readonly logger = new Logger(TenantPreferenceService.name);

  constructor(
    @InjectRepository(TenantPreference)
    private readonly preferenceRepository: Repository<TenantPreference>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getTenantPreferences(tenantId: string): Promise<TenantPreference[]> {
    try {
      return await this.preferenceRepository.find({
        where: { tenantId, isEnabled: true },
      });
    } catch (error) {
      this.logger.error(`Failed to get preferences for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  async getPreferenceForCategory(
    tenantId: string,
    category: NotificationCategory,
  ): Promise<TenantPreference | null> {
    try {
      return await this.preferenceRepository.findOne({
        where: {
          tenantId,
          notificationCategory: category,
          isEnabled: true,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to get preference for tenant ${tenantId}, category ${category}:`, error);
      throw error;
    }
  }

  async createDefaultPreferences(tenantId: string): Promise<TenantPreference[]> {
    try {
      const preferences = [];

      // Create default preferences for invoice-related notifications
      const invoiceCategories = [
        NotificationCategory.INVOICE_GENERATED,
        NotificationCategory.INVOICE_OVERDUE,
        NotificationCategory.PAYMENT_RECEIVED,
      ];

      for (const category of invoiceCategories) {
        const preference = this.preferenceRepository.create({
          tenantId,
          notificationCategory: category,
          enabledChannels: [NotificationType.EMAIL],
          isEnabled: true,
          emailFrequency: 'immediate',
          languagePreference: 'en',
          timezone: 'UTC',
          updatedBy: 'system',
        });

        const savedPreference = await this.preferenceRepository.save(preference);
        preferences.push(savedPreference);
      }

      this.logger.log(`Created default preferences for tenant ${tenantId}`);
      return preferences;
    } catch (error) {
      this.logger.error(`Failed to create default preferences for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  async updatePreference(
    tenantId: string,
    category: NotificationCategory,
    updates: Partial<TenantPreference>,
  ): Promise<TenantPreference> {
    try {
      let preference = await this.getPreferenceForCategory(tenantId, category);

      if (!preference) {
        // Create new preference if it doesn't exist
        preference = this.preferenceRepository.create({
          tenantId,
          notificationCategory: category,
          ...updates,
          updatedBy: 'tenant',
        });
      } else {
        // Update existing preference
        Object.assign(preference, updates);
        preference.updatedBy = 'tenant';
      }

      const savedPreference = await this.preferenceRepository.save(preference);
      this.logger.log(`Updated preference for tenant ${tenantId}, category ${category}`);
      return savedPreference;
    } catch (error) {
      this.logger.error(`Failed to update preference for tenant ${tenantId}, category ${category}:`, error);
      throw error;
    }
  }

  async shouldSendNotification(
    tenantId: string,
    category: NotificationCategory,
    channel: NotificationType,
  ): Promise<boolean> {
    try {
      const preference = await this.getPreferenceForCategory(tenantId, category);

      // If no preference exists, use default behavior (email enabled)
      if (!preference) {
        return channel === NotificationType.EMAIL;
      }

      return preference.isEnabled && preference.enabledChannels.includes(channel);
    } catch (error) {
      this.logger.error(`Failed to check notification preference for tenant ${tenantId}:`, error);
      // Default to true for safety
      return true;
    }
  }

  async getEnabledChannels(
    tenantId: string,
    category: NotificationCategory,
  ): Promise<NotificationType[]> {
    try {
      const preference = await this.getPreferenceForCategory(tenantId, category);

      if (!preference) {
        return [NotificationType.EMAIL]; // Default
      }

      return preference.enabledChannels;
    } catch (error) {
      this.logger.error(`Failed to get enabled channels for tenant ${tenantId}:`, error);
      return [NotificationType.EMAIL]; // Fallback
    }
  }

  async disableNotificationCategory(
    tenantId: string,
    category: NotificationCategory,
  ): Promise<void> {
    try {
      await this.preferenceRepository.update(
        { tenantId, notificationCategory: category },
        { isEnabled: false, updatedBy: 'tenant' }
      );

      this.logger.log(`Disabled notifications for tenant ${tenantId}, category ${category}`);
    } catch (error) {
      this.logger.error(`Failed to disable notifications for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  async enableNotificationCategory(
    tenantId: string,
    category: NotificationCategory,
  ): Promise<void> {
    try {
      const preference = await this.getPreferenceForCategory(tenantId, category);

      if (preference) {
        await this.preferenceRepository.update(
          { id: preference.id },
          { isEnabled: true, updatedBy: 'tenant' }
        );
      } else {
        // Create default preference
        await this.createDefaultPreferences(tenantId);
      }

      this.logger.log(`Enabled notifications for tenant ${tenantId}, category ${category}`);
    } catch (error) {
      this.logger.error(`Failed to enable notifications for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  async batchUpdatePreferences(
    tenantId: string,
    categoryPreferences: Array<{
      category: NotificationCategory;
      enabledChannels: NotificationType[];
      isEnabled: boolean;
      emailFrequency?: 'immediate' | 'daily' | 'weekly';
    }>,
  ): Promise<TenantPreference[]> {
    try {
      const results = [];

      for (const pref of categoryPreferences) {
        const result = await this.updatePreference(tenantId, pref.category, {
          enabledChannels: pref.enabledChannels,
          isEnabled: pref.isEnabled,
          emailFrequency: pref.emailFrequency || 'immediate',
        });
        results.push(result);
      }

      this.logger.log(`Batch updated preferences for tenant ${tenantId}`);
      return results;
    } catch (error) {
      this.logger.error(`Failed to batch update preferences for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  async getTenantNotificationSummary(tenantId: string): Promise<any> {
    try {
      const preferences = await this.getTenantPreferences(tenantId);
      const summary = {
        totalPreferences: preferences.length,
        enabledCategories: preferences.filter(p => p.isEnabled).length,
        emailEnabled: preferences.filter(p => p.enabledChannels.includes(NotificationType.EMAIL)).length,
        smsEnabled: preferences.filter(p => p.enabledChannels.includes(NotificationType.SMS)).length,
        pushEnabled: preferences.filter(p => p.enabledChannels.includes(NotificationType.PUSH)).length,
      };
      return summary;
    } catch (error) {
      this.logger.error(`Failed to get notification summary for tenant ${tenantId}:`, error);
      throw error;
    }
  }
}