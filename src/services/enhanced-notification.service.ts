import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';
import { TenantPreferenceService } from './tenant-preference.service';
import { NotificationType, NotificationCategory } from '../entities/tenant-preference.entity';
// import { UserService } from '../../../../zariya-user-service/src/services/user.service'; // TODO: Cross-service integration

@Injectable()
export class EnhancedNotificationService {
  private readonly logger = new Logger(EnhancedNotificationService.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly tenantPreferenceService: TenantPreferenceService,
    // private readonly userService: UserService, // TODO: Re-enable when user service integration is available
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async sendInvoiceNotificationWithPreferences(
    invoice: Invoice,
    pdfPath: string,
  ): Promise<void> {
    try {
      const tenant = await this.getUserById(invoice.tenantId);
      if (!tenant) {
        this.logger.error(`Tenant not found for invoice ${invoice.invoiceNumber}`);
        return;
      }

      // Check tenant preferences
      const shouldSend = await this.tenantPreferenceService.shouldSendNotification(
        invoice.tenantId,
        NotificationCategory.INVOICE_GENERATED,
        NotificationType.EMAIL
      );

      if (!shouldSend) {
        this.logger.log(`Invoice notifications disabled for tenant ${invoice.tenantId}`);
        return;
      }

      // Send the notification
      await this.notificationService.sendInvoiceNotification(invoice, tenant, pdfPath);

      this.logger.log(`Invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send invoice notification for invoice ${invoice.invoiceNumber}:`, error);
      // Don't throw error to avoid breaking the invoice generation flow
    }
  }

  async sendOverdueInvoiceNotificationWithPreferences(
    invoice: Invoice,
  ): Promise<void> {
    try {
      const tenant = await this.getUserById(invoice.tenantId);
      if (!tenant) {
        this.logger.error(`Tenant not found for invoice ${invoice.invoiceNumber}`);
        return;
      }

      // Check tenant preferences
      const shouldSend = await this.tenantPreferenceService.shouldSendNotification(
        invoice.tenantId,
        NotificationCategory.INVOICE_OVERDUE,
        NotificationType.EMAIL
      );

      if (!shouldSend) {
        this.logger.log(`Overdue invoice notifications disabled for tenant ${invoice.tenantId}`);
        return;
      }

      // Send the notification
      await this.notificationService.sendOverdueInvoiceNotification(invoice, tenant);

      this.logger.log(`Overdue invoice notification sent to tenant ${tenant.email} for invoice ${invoice.invoiceNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send overdue invoice notification for invoice ${invoice.invoiceNumber}:`, error);
    }
  }

  async sendPaymentReceiptNotificationWithPreferences(
    receipt: Receipt,
    invoice: Invoice,
    pdfPath: string,
  ): Promise<void> {
    try {
      const tenant = await this.getUserById(invoice.tenantId);
      if (!tenant) {
        this.logger.error(`Tenant not found for receipt ${receipt.receiptNumber}`);
        return;
      }

      // Check tenant preferences
      const shouldSend = await this.tenantPreferenceService.shouldSendNotification(
        invoice.tenantId,
        NotificationCategory.PAYMENT_RECEIVED,
        NotificationType.EMAIL
      );

      if (!shouldSend) {
        this.logger.log(`Payment receipt notifications disabled for tenant ${invoice.tenantId}`);
        return;
      }

      // Send the notification
      await this.notificationService.sendPaymentReceiptNotification(receipt, invoice, tenant, pdfPath);

      this.logger.log(`Payment receipt notification sent to tenant ${tenant.email} for receipt ${receipt.receiptNumber}`);
    } catch (error) {
      this.logger.error(`Failed to send payment receipt notification for receipt ${receipt.receiptNumber}:`, error);
    }
  }

  async setupDefaultPreferencesForNewTenant(tenantId: string): Promise<void> {
    try {
      await this.tenantPreferenceService.createDefaultPreferences(tenantId);
      this.logger.log(`Default notification preferences set up for new tenant ${tenantId}`);
    } catch (error) {
      this.logger.error(`Failed to set up default preferences for tenant ${tenantId}:`, error);
      // Don't throw error to avoid breaking tenant creation
    }
  }

  async sendBulkInvoiceNotifications(
    invoices: Array<{ invoice: Invoice; pdfPath: string }>,
  ): Promise<{
    success: number;
    failed: number;
    errors: Array<{ invoiceNumber: string; error: string }>;
  }> {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ invoiceNumber: string; error: string }>,
    };

    for (const { invoice, pdfPath } of invoices) {
      try {
        await this.sendInvoiceNotificationWithPreferences(invoice, pdfPath);
        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          invoiceNumber: invoice.invoiceNumber,
          error: error.message,
        });
      }
    }

    this.logger.log(`Bulk invoice notifications completed: ${results.success} successful, ${results.failed} failed`);
    return results;
  }

  async sendBulkOverdueNotifications(
    invoices: Invoice[],
  ): Promise<{
    success: number;
    failed: number;
    errors: Array<{ invoiceNumber: string; error: string }>;
  }> {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ invoiceNumber: string; error: string }>,
    };

    for (const invoice of invoices) {
      try {
        await this.sendOverdueInvoiceNotificationWithPreferences(invoice);
        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          invoiceNumber: invoice.invoiceNumber,
          error: error.message,
        });
      }
    }

    this.logger.log(`Bulk overdue notifications completed: ${results.success} successful, ${results.failed} failed`);
    return results;
  }

  private async getUserById(userId: string): Promise<User | null> {
    try {
      // TODO: Re-enable when user service integration is available
      // Try to get from user service first
      // const user = await this.userService.getUserProfile(userId);
      // if (user) {
      //   return user as User;
      // }
      const user = null; // Mock for now

      // Fallback to local repository
      return await this.userRepository.findOne({ where: { id: userId } });
    } catch (error) {
      this.logger.error(`Failed to get user ${userId}:`, error);
      return null;
    }
  }

  async getTenantNotificationSummary(tenantId: string): Promise<{
    enabledCategories: NotificationCategory[];
    disabledCategories: NotificationCategory[];
    preferences: any[];
  }> {
    try {
      const preferences = await this.tenantPreferenceService.getTenantPreferences(tenantId);

      const enabledCategories: NotificationCategory[] = [];
      const disabledCategories: NotificationCategory[] = [];

      for (const pref of preferences) {
        if (pref.isEnabled) {
          enabledCategories.push(pref.notificationCategory);
        } else {
          disabledCategories.push(pref.notificationCategory);
        }
      }

      return {
        enabledCategories,
        disabledCategories,
        preferences,
      };
    } catch (error) {
      this.logger.error(`Failed to get notification summary for tenant ${tenantId}:`, error);
      throw error;
    }
  }
}