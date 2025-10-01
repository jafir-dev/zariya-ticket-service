import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnhancedNotificationService } from '../../../src/services/enhanced-notification.service';
import { NotificationService } from '../../../src/services/notification.service';
import { TenantPreferenceService } from '../../../src/services/tenant-preference.service';
import { Invoice } from '../../../src/entities/invoice.entity';
import { Receipt } from '../../../src/entities/receipt.entity';
import { User } from '../../../src/entities/user.entity';
import { TenantPreference, NotificationType, NotificationCategory } from '../../../src/entities/tenant-preference.entity';
import { UserService } from '../../../../zariya-user-service/src/services/user.service';

describe('EnhancedNotificationService', () => {
  let service: EnhancedNotificationService;
  let notificationService: NotificationService;
  let tenantPreferenceService: TenantPreferenceService;
  let userService: UserService;
  let userRepository: Repository<User>;

  const mockNotificationService = {
    sendInvoiceNotification: jest.fn(),
    sendOverdueInvoiceNotification: jest.fn(),
    sendPaymentReceiptNotification: jest.fn(),
  };

  const mockTenantPreferenceService = {
    shouldSendNotification: jest.fn(),
    getTenantPreferences: jest.fn(),
    createDefaultPreferences: jest.fn(),
    getTenantNotificationSummary: jest.fn(),
  };

  const mockUserService = {
    getUserProfile: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockTenant: User = {
    id: 'tenant-id',
    email: 'tenant@example.com',
    firstName: 'John',
    lastName: 'Doe',
  };

  const mockInvoice: Invoice = {
    id: 'invoice-id',
    invoiceNumber: 'INV-202510-0001',
    tenantId: 'tenant-id',
    amount: 150.00,
    status: 'SENT' as any,
  } as Invoice;

  const mockReceipt: Receipt = {
    id: 'receipt-id',
    receiptNumber: 'REC-202510-0001',
    invoiceId: 'invoice-id',
    amount: 150.00,
    paymentMethod: 'Credit Card',
    transactionId: 'txn_123456',
  } as Receipt;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnhancedNotificationService,
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
        {
          provide: TenantPreferenceService,
          useValue: mockTenantPreferenceService,
        },
        {
          provide: UserService,
          useValue: mockUserService,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<EnhancedNotificationService>(EnhancedNotificationService);
    notificationService = module.get<NotificationService>(NotificationService);
    tenantPreferenceService = module.get<TenantPreferenceService>(TenantPreferenceService);
    userService = module.get<UserService>(UserService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendInvoiceNotificationWithPreferences', () => {
    it('should send invoice notification when preferences allow it', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(true);
      mockNotificationService.sendInvoiceNotification.mockResolvedValue(undefined);

      const pdfPath = '/uploads/invoices/invoice-INV-202510-0001.pdf';

      await service.sendInvoiceNotificationWithPreferences(mockInvoice, pdfPath);

      expect(mockUserService.getUserProfile).toHaveBeenCalledWith(mockInvoice.tenantId);
      expect(mockTenantPreferenceService.shouldSendNotification).toHaveBeenCalledWith(
        mockInvoice.tenantId,
        NotificationCategory.INVOICE_GENERATED,
        NotificationType.EMAIL
      );
      expect(mockNotificationService.sendInvoiceNotification).toHaveBeenCalledWith(
        mockInvoice,
        mockTenant,
        pdfPath
      );
    });

    it('should not send notification when tenant not found', async () => {
      mockUserService.getUserProfile.mockResolvedValue(null);
      mockUserRepository.findOne.mockResolvedValue(null);

      await service.sendInvoiceNotificationWithPreferences(mockInvoice, '/path/to/pdf.pdf');

      expect(mockTenantPreferenceService.shouldSendNotification).not.toHaveBeenCalled();
      expect(mockNotificationService.sendInvoiceNotification).not.toHaveBeenCalled();
    });

    it('should not send notification when preferences prevent it', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(false);

      await service.sendInvoiceNotificationWithPreferences(mockInvoice, '/path/to/pdf.pdf');

      expect(mockNotificationService.sendInvoiceNotification).not.toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      mockUserService.getUserProfile.mockRejectedValue(new Error('User service error'));

      await service.sendInvoiceNotificationWithPreferences(mockInvoice, '/path/to/pdf.pdf');

      expect(mockNotificationService.sendInvoiceNotification).not.toHaveBeenCalled();
    });
  });

  describe('sendOverdueInvoiceNotificationWithPreferences', () => {
    it('should send overdue notification when preferences allow it', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(true);
      mockNotificationService.sendOverdueInvoiceNotification.mockResolvedValue(undefined);

      await service.sendOverdueInvoiceNotificationWithPreferences(mockInvoice);

      expect(mockTenantPreferenceService.shouldSendNotification).toHaveBeenCalledWith(
        mockInvoice.tenantId,
        NotificationCategory.INVOICE_OVERDUE,
        NotificationType.EMAIL
      );
      expect(mockNotificationService.sendOverdueInvoiceNotification).toHaveBeenCalledWith(
        mockInvoice,
        mockTenant
      );
    });
  });

  describe('sendPaymentReceiptNotificationWithPreferences', () => {
    it('should send receipt notification when preferences allow it', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(true);
      mockNotificationService.sendPaymentReceiptNotification.mockResolvedValue(undefined);

      const pdfPath = '/uploads/receipts/receipt-REC-202510-0001.pdf';

      await service.sendPaymentReceiptNotificationWithPreferences(mockReceipt, mockInvoice, pdfPath);

      expect(mockTenantPreferenceService.shouldSendNotification).toHaveBeenCalledWith(
        mockInvoice.tenantId,
        NotificationCategory.PAYMENT_RECEIVED,
        NotificationType.EMAIL
      );
      expect(mockNotificationService.sendPaymentReceiptNotification).toHaveBeenCalledWith(
        mockReceipt,
        mockInvoice,
        mockTenant,
        pdfPath
      );
    });
  });

  describe('setupDefaultPreferencesForNewTenant', () => {
    it('should setup default preferences for new tenant', async () => {
      const tenantId = 'new-tenant-id';
      mockTenantPreferenceService.createDefaultPreferences.mockResolvedValue([]);

      await service.setupDefaultPreferencesForNewTenant(tenantId);

      expect(mockTenantPreferenceService.createDefaultPreferences).toHaveBeenCalledWith(tenantId);
    });

    it('should handle errors when setting up default preferences', async () => {
      const tenantId = 'new-tenant-id';
      mockTenantPreferenceService.createDefaultPreferences.mockRejectedValue(new Error('Database error'));

      await service.setupDefaultPreferencesForNewTenant(tenantId);

      // Should not throw error
      expect(mockTenantPreferenceService.createDefaultPreferences).toHaveBeenCalledWith(tenantId);
    });
  });

  describe('sendBulkInvoiceNotifications', () => {
    it('should send bulk notifications successfully', async () => {
      const invoices = [
        { invoice: mockInvoice, pdfPath: '/path/to/pdf1.pdf' },
        {
          invoice: {
            ...mockInvoice,
            id: 'invoice-id-2',
            invoiceNumber: 'INV-202510-0002',
          },
          pdfPath: '/path/to/pdf2.pdf',
        },
      ];

      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(true);
      mockNotificationService.sendInvoiceNotification.mockResolvedValue(undefined);

      const result = await service.sendBulkInvoiceNotifications(invoices);

      expect(result.success).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.errors).toHaveLength(0);
      expect(mockNotificationService.sendInvoiceNotification).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures in bulk notifications', async () => {
      const invoices = [
        { invoice: mockInvoice, pdfPath: '/path/to/pdf1.pdf' },
        {
          invoice: {
            ...mockInvoice,
            id: 'invoice-id-2',
            invoiceNumber: 'INV-202510-0002',
          },
          pdfPath: '/path/to/pdf2.pdf',
        },
      ];

      mockUserService.getUserProfile.mockResolvedValue(mockTenant);
      mockTenantPreferenceService.shouldSendNotification.mockResolvedValue(true);
      mockNotificationService.sendInvoiceNotification
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Email service error'));

      const result = await service.sendBulkInvoiceNotifications(invoices);

      expect(result.success).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].invoiceNumber).toBe('INV-202510-0002');
    });
  });

  describe('getTenantNotificationSummary', () => {
    it('should return notification summary for tenant', async () => {
      const tenantId = 'tenant-id';
      const mockPreferences = [
        {
          id: 'pref-1',
          notificationCategory: NotificationCategory.INVOICE_GENERATED,
          isEnabled: true,
        },
        {
          id: 'pref-2',
          notificationCategory: NotificationCategory.INVOICE_OVERDUE,
          isEnabled: false,
        },
      ] as TenantPreference[];

      mockTenantPreferenceService.getTenantPreferences.mockResolvedValue(mockPreferences);

      const result = await service.getTenantNotificationSummary(tenantId);

      expect(result.enabledCategories).toContain(NotificationCategory.INVOICE_GENERATED);
      expect(result.disabledCategories).toContain(NotificationCategory.INVOICE_OVERDUE);
      expect(result.preferences).toEqual(mockPreferences);
    });
  });
});