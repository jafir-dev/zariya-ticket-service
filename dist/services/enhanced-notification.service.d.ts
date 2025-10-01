import { Repository } from 'typeorm';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';
import { TenantPreferenceService, NotificationCategory } from './tenant-preference.service';
import { UserService } from '../../../../zariya-user-service/src/services/user.service';
export declare class EnhancedNotificationService {
    private readonly notificationService;
    private readonly tenantPreferenceService;
    private readonly userService;
    private readonly userRepository;
    private readonly logger;
    constructor(notificationService: NotificationService, tenantPreferenceService: TenantPreferenceService, userService: UserService, userRepository: Repository<User>);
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
