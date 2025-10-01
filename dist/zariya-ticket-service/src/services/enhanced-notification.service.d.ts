import { Repository } from 'typeorm';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';
import { TenantPreferenceService } from './tenant-preference.service';
import { NotificationCategory } from '../entities/tenant-preference.entity';
export declare class EnhancedNotificationService {
    private readonly notificationService;
    private readonly tenantPreferenceService;
    private readonly userRepository;
    private readonly logger;
    constructor(notificationService: NotificationService, tenantPreferenceService: TenantPreferenceService, userRepository: Repository<User>);
    sendInvoiceNotificationWithPreferences(invoice: Invoice, pdfPath: string): Promise<void>;
    sendOverdueInvoiceNotificationWithPreferences(invoice: Invoice): Promise<void>;
    sendPaymentReceiptNotificationWithPreferences(receipt: Receipt, invoice: Invoice, pdfPath: string): Promise<void>;
    setupDefaultPreferencesForNewTenant(tenantId: string): Promise<void>;
    sendBulkInvoiceNotifications(invoices: Array<{
        invoice: Invoice;
        pdfPath: string;
    }>): Promise<{
        success: number;
        failed: number;
        errors: Array<{
            invoiceNumber: string;
            error: string;
        }>;
    }>;
    sendBulkOverdueNotifications(invoices: Invoice[]): Promise<{
        success: number;
        failed: number;
        errors: Array<{
            invoiceNumber: string;
            error: string;
        }>;
    }>;
    private getUserById;
    getTenantNotificationSummary(tenantId: string): Promise<{
        enabledCategories: NotificationCategory[];
        disabledCategories: NotificationCategory[];
        preferences: any[];
    }>;
}
