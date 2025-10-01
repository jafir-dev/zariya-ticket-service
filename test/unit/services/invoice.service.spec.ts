import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceService } from '../../../src/services/invoice.service';
import { Invoice } from '../../../src/entities/invoice.entity';
import { Receipt } from '../../../src/entities/receipt.entity';
import { Ticket } from '../../../src/entities/ticket.entity';
import { Quote } from '../../../src/entities/quote.entity';
import { PdfGenerationService } from '../../../src/services/pdf-generation.service';
import { NotificationService } from '../../../src/services/notification.service';
import { EnhancedNotificationService } from '../../../src/services/enhanced-notification.service';
import { UserService } from '../../../../zariya-user-service/src/services/user.service';
import { InvoiceMonitoringService } from '../../../src/services/invoice-monitoring.service';
import { InvoiceStatus } from '../../../src/entities/invoice.entity';

describe('InvoiceService', () => {
  let service: InvoiceService;
  let invoiceRepository: Repository<Invoice>;
  let receiptRepository: Repository<Receipt>;
  let ticketRepository: Repository<Ticket>;
  let quoteRepository: Repository<Quote>;
  let pdfGenerationService: PdfGenerationService;
  let notificationService: NotificationService;
  let userService: UserService;

  const mockInvoiceRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
  };

  const mockReceiptRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockTicketRepository = {
    findOne: jest.fn(),
  };

  const mockQuoteRepository = {};

  const mockPdfGenerationService = {
    generateInvoicePdf: jest.fn(),
    generateReceiptPdf: jest.fn(),
    deletePdfFile: jest.fn(),
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
    uploadsDir: '/tmp/uploads',
    addFmcHeader: jest.fn(),
    addFmcFooter: jest.fn(),
    validateInvoiceInputs: jest.fn(),
    sanitizeFilename: jest.fn(),
    getSafeFilePath: jest.fn(),
  } as any;

  const mockNotificationService = {
    sendEmail: jest.fn(),
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
    userRepository: {},
    ticketRepository: {},
    mailerService: {},
    sendSms: jest.fn(),
    sendPushNotification: jest.fn(),
    sendInAppNotification: jest.fn(),
    sendBulkEmail: jest.fn(),
    sendBulkSms: jest.fn(),
    sendBulkPushNotification: jest.fn(),
    sendBulkInAppNotification: jest.fn(),
    sendTemplateEmail: jest.fn(),
    sendTemplateSms: jest.fn(),
    sendTemplatePushNotification: jest.fn(),
    sendTemplateInAppNotification: jest.fn(),
  } as any;

  const mockEnhancedNotificationService = {
    sendInvoiceNotificationWithPreferences: jest.fn(),
    sendPaymentReceiptNotificationWithPreferences: jest.fn(),
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
  } as any;

  const mockUserService = {
    getUserProfile: jest.fn(),
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
    userRepository: {},
    ticketRepository: {},
    quoteRepository: {},
    invoiceRepository: {},
    receiptRepository: {},
    tenantPreferenceRepository: {},
    notificationRepository: {},
  } as any;

  const mockMonitoringService = {
    trackInvoiceGeneration: jest.fn(),
    trackPayment: jest.fn(),
    trackFailedGeneration: jest.fn(),
    trackPdfDownload: jest.fn(),
    logger: { log: jest.fn(), error: jest.fn(), warn: jest.fn() },
    getMetrics: jest.fn(),
    getAlerts: jest.fn(),
    getHealthStatus: jest.fn(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvoiceService,
        {
          provide: getRepositoryToken(Invoice),
          useValue: mockInvoiceRepository,
        },
        {
          provide: getRepositoryToken(Receipt),
          useValue: mockReceiptRepository,
        },
        {
          provide: getRepositoryToken(Ticket),
          useValue: mockTicketRepository,
        },
        {
          provide: getRepositoryToken(Quote),
          useValue: mockQuoteRepository,
        },
        {
          provide: PdfGenerationService,
          useValue: mockPdfGenerationService,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
        {
          provide: UserService,
          useValue: mockUserService,
        },
        {
          provide: EnhancedNotificationService,
          useValue: mockEnhancedNotificationService,
        },
      ],
    }).compile();

    service = module.get<InvoiceService>(InvoiceService);
    invoiceRepository = module.get<Repository<Invoice>>(getRepositoryToken(Invoice));
    receiptRepository = module.get<Repository<Receipt>>(getRepositoryToken(Receipt));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    pdfGenerationService = module.get<PdfGenerationService>(PdfGenerationService);
    notificationService = module.get<NotificationService>(NotificationService);
    userService = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateInvoiceForCompletedTicket', () => {
    it('should generate invoice for completed ticket with approved quote', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        status: 'COMPLETED',
        creatorId: 'tenant-id',
        supervisorId: 'supervisor-id',
        quote: {
          id: 'quote-id',
          status: 'APPROVED',
          totalCost: 150.00,
        },
      };

      const mockInvoice = {
        id: 'invoice-id',
        invoiceNumber: 'INV-202510-0001',
        ticketId: 'test-ticket-id',
        quoteId: 'quote-id',
        tenantId: 'tenant-id',
        supervisorId: 'supervisor-id',
        amount: 150.00,
        status: InvoiceStatus.GENERATED,
        dueDate: expect.any(Date),
        generatedAt: expect.any(Date),
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockInvoiceRepository.findOne.mockResolvedValue(null); // No existing invoice
      mockInvoiceRepository.create.mockReturnValue(mockInvoice);
      mockInvoiceRepository.save.mockResolvedValue(mockInvoice);

      mockUserService.getUserProfile
        .mockResolvedValueOnce({ firstName: 'John', lastName: 'Doe', email: 'john@example.com' })
        .mockResolvedValueOnce({ firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com' });

      mockPdfGenerationService.generateInvoicePdf.mockResolvedValue('/uploads/invoices/invoice-INV-202510-0001.pdf');

      const result = await service.generateInvoiceForCompletedTicket('test-ticket-id');

      expect(result).toEqual(mockInvoice);
      expect(mockInvoiceRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ticketId: 'test-ticket-id',
        quoteId: 'quote-id',
        amount: 150.00,
        status: InvoiceStatus.GENERATED,
      }));
      expect(mockPdfGenerationService.generateInvoicePdf).toHaveBeenCalled();
      expect(mockNotificationService.sendEmail).toHaveBeenCalled();
    });

    it('should throw error if ticket not found', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.generateInvoiceForCompletedTicket('non-existent-ticket'))
        .rejects.toThrow('Ticket with ID non-existent-ticket not found');
    });

    it('should throw error if ticket not completed', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        status: 'IN_PROGRESS',
        quote: {
          id: 'quote-id',
          status: 'APPROVED',
          totalCost: 150.00,
        },
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);

      await expect(service.generateInvoiceForCompletedTicket('test-ticket-id'))
        .rejects.toThrow('Ticket must be completed to generate invoice');
    });

    it('should throw error if no approved quote', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        status: 'COMPLETED',
        quote: null,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);

      await expect(service.generateInvoiceForCompletedTicket('test-ticket-id'))
        .rejects.toThrow('Ticket must have an approved quote to generate invoice');
    });

    it('should return existing invoice if already exists', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        status: 'COMPLETED',
        quote: {
          id: 'quote-id',
          status: 'APPROVED',
          totalCost: 150.00,
        },
      };

      const existingInvoice = {
        id: 'existing-invoice-id',
        invoiceNumber: 'INV-202510-0001',
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockInvoiceRepository.findOne.mockResolvedValue(existingInvoice);

      const result = await service.generateInvoiceForCompletedTicket('test-ticket-id');

      expect(result).toEqual(existingInvoice);
      expect(mockInvoiceRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('createReceipt', () => {
    it('should create receipt for invoice', async () => {
      const mockInvoice = {
        id: 'invoice-id',
        invoiceNumber: 'INV-202510-0001',
        amount: 150.00,
        status: InvoiceStatus.SENT,
      };

      const mockReceipt = {
        id: 'receipt-id',
        receiptNumber: 'REC-202510-0001',
        invoiceId: 'invoice-id',
        amount: 150.00,
        paymentMethod: 'Credit Card',
        transactionId: 'txn_123456',
      };

      jest.spyOn(service, 'getInvoiceById').mockResolvedValue(mockInvoice as any);
      mockReceiptRepository.create.mockReturnValue(mockReceipt);
      mockReceiptRepository.save.mockResolvedValue(mockReceipt);
      mockPdfGenerationService.generateReceiptPdf.mockResolvedValue('/uploads/invoices/receipt-REC-202510-0001.pdf');

      jest.spyOn(service, 'updateInvoiceStatus').mockResolvedValue(mockInvoice as any);

      const result = await service.createReceipt(
        'invoice-id',
        'Credit Card',
        'txn_123456',
        'Payment received'
      );

      expect(result).toEqual(mockReceipt);
      expect(mockReceiptRepository.create).toHaveBeenCalledWith({
        invoiceId: 'invoice-id',
        amount: 150.00,
        paymentMethod: 'Credit Card',
        transactionId: 'txn_123456',
        notes: 'Payment received',
      });
      expect(service.updateInvoiceStatus).toHaveBeenCalledWith('invoice-id', InvoiceStatus.PAID, 'Payment received');
    });

    it('should throw error if invoice status is invalid', async () => {
      const mockInvoice = {
        id: 'invoice-id',
        status: InvoiceStatus.GENERATED,
      };

      jest.spyOn(service, 'getInvoiceById').mockResolvedValue(mockInvoice as any);

      await expect(service.createReceipt('invoice-id', 'Credit Card'))
        .rejects.toThrow('Invoice must be sent or overdue to create receipt');
    });
  });

  describe('getInvoiceById', () => {
    it('should return invoice with relations', async () => {
      const mockInvoice = {
        id: 'invoice-id',
        ticket: { id: 'ticket-id' },
        quote: { id: 'quote-id' },
        tenant: { id: 'tenant-id' },
        supervisor: { id: 'supervisor-id' },
        receipts: [],
      };

      mockInvoiceRepository.findOne.mockResolvedValue(mockInvoice);

      const result = await service.getInvoiceById('invoice-id');

      expect(result).toEqual(mockInvoice);
      expect(mockInvoiceRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'invoice-id' },
        relations: ['ticket', 'quote', 'tenant', 'supervisor', 'receipts']
      });
    });

    it('should throw error if invoice not found', async () => {
      mockInvoiceRepository.findOne.mockResolvedValue(null);

      await expect(service.getInvoiceById('non-existent-id'))
        .rejects.toThrow('Invoice with ID non-existent-id not found');
    });
  });

  describe('generateInvoiceNumber', () => {
    it('should generate sequential invoice number', async () => {
      const date = new Date('2025-10-01');
      jest.spyOn(date, 'getMonth').mockReturnValue(9); // October (0-indexed)
      jest.spyOn(date, 'getFullYear').mockReturnValue(2025);

      mockInvoiceRepository.count.mockResolvedValue(5); // 5 existing invoices this month

      const serviceWithMockedDate = new InvoiceService(
        mockInvoiceRepository as any,
        mockReceiptRepository as any,
        mockTicketRepository as any,
        mockQuoteRepository as any,
        mockPdfGenerationService,
        mockNotificationService,
        mockEnhancedNotificationService,
        mockUserService,
        mockMonitoringService
      );

      // Mock Date.now() to return consistent timestamp
      const originalDateNow = Date.now;
      Date.now = jest.fn().mockReturnValue(date.getTime());

      const result = await (service as any).generateInvoiceNumber();

      expect(result).toBe('INV-202510-0006'); // 5 existing + 1 = 6th invoice

      Date.now = originalDateNow;
    });

    it('should handle zero existing invoices', async () => {
      const date = new Date('2025-10-01');
      jest.spyOn(date, 'getMonth').mockReturnValue(9);
      jest.spyOn(date, 'getFullYear').mockReturnValue(2025);

      mockInvoiceRepository.count.mockResolvedValue(0); // No existing invoices

      const serviceWithMockedDate = new InvoiceService(
        mockInvoiceRepository as any,
        mockReceiptRepository as any,
        mockTicketRepository as any,
        mockQuoteRepository as any,
        mockPdfGenerationService,
        mockNotificationService,
        mockEnhancedNotificationService,
        mockUserService,
        mockMonitoringService
      );

      const originalDateNow = Date.now;
      Date.now = jest.fn().mockReturnValue(date.getTime());

      const result = await (service as any).generateInvoiceNumber();

      expect(result).toBe('INV-202510-0001'); // First invoice

      Date.now = originalDateNow;
    });

    it('should handle database errors gracefully', async () => {
      mockInvoiceRepository.count.mockRejectedValue(new Error('Database error'));

      await expect((service as any).generateInvoiceNumber())
        .rejects.toThrow('Database error');
    });
  });

  describe('updateInvoiceStatus', () => {
    it('should update invoice status successfully', async () => {
      const mockInvoice = {
        id: 'invoice-id',
        status: InvoiceStatus.GENERATED,
      };

      const updatedInvoice = {
        ...mockInvoice,
        status: InvoiceStatus.SENT,
      };

      mockInvoiceRepository.findOne.mockResolvedValue(mockInvoice);
      mockInvoiceRepository.save.mockResolvedValue(updatedInvoice);

      const result = await service.updateInvoiceStatus('invoice-id', InvoiceStatus.SENT, 'Invoice sent to tenant');

      expect(result).toEqual(updatedInvoice);
      expect(mockInvoiceRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        status: InvoiceStatus.SENT,
        notes: 'Invoice sent to tenant',
      }));
    });

    it('should throw error if invoice not found', async () => {
      mockInvoiceRepository.findOne.mockResolvedValue(null);

      await expect(service.updateInvoiceStatus('non-existent-id', InvoiceStatus.SENT))
        .rejects.toThrow('Invoice with ID non-existent-id not found');
    });

    it('should handle invalid status transitions', async () => {
      const mockInvoice = {
        id: 'invoice-id',
        status: InvoiceStatus.CANCELLED,
      };

      mockInvoiceRepository.findOne.mockResolvedValue(mockInvoice);

      await expect(service.updateInvoiceStatus('invoice-id', InvoiceStatus.SENT))
        .rejects.toThrow('Cannot update cancelled invoice');
    });
  });

  describe('getInvoicesByUser', () => {
    it('should return invoices for tenant user', async () => {
      const mockInvoices = [
        {
          id: 'invoice-1',
          tenantId: 'tenant-id',
          status: InvoiceStatus.SENT,
        },
        {
          id: 'invoice-2',
          tenantId: 'tenant-id',
          status: InvoiceStatus.PAID,
        },
      ];

      mockInvoiceRepository.find.mockResolvedValue(mockInvoices);

      const result = await service.getInvoicesByUser('tenant-id', 'TENANT');

      expect(result).toEqual(mockInvoices);
      expect(mockInvoiceRepository.find).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-id' },
        relations: ['ticket', 'quote', 'receipts'],
      });
    });

    it('should return invoices for supervisor user', async () => {
      const mockInvoices = [
        {
          id: 'invoice-1',
          supervisorId: 'supervisor-id',
          status: InvoiceStatus.GENERATED,
        },
      ];

      mockInvoiceRepository.find.mockResolvedValue(mockInvoices);

      const result = await service.getInvoicesByUser('supervisor-id', 'SUPERVISOR');

      expect(result).toEqual(mockInvoices);
      expect(mockInvoiceRepository.find).toHaveBeenCalledWith({
        where: { supervisorId: 'supervisor-id' },
        relations: ['ticket', 'quote', 'receipts'],
      });
    });

    it('should throw error for invalid user role', async () => {
      await expect(service.getInvoicesByUser('user-id', 'INVALID_ROLE'))
        .rejects.toThrow('Invalid user role');
    });
  });

  });