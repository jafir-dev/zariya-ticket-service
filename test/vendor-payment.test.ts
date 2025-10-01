import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VendorPaymentService } from '../src/services/vendor-payment.service';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { VendorProfile } from '../src/entities/vendor-profile.entity';
import { Invoice, InvoiceStatus } from '../src/entities/invoice.entity';
import { AssignmentStatus } from '../src/entities/assignment.entity';

describe('VendorPaymentService', () => {
  let service: VendorPaymentService;
  let assignmentRepository: Repository<TicketAssignment>;
  let vendorRepository: Repository<VendorProfile>;
  let invoiceRepository: Repository<Invoice>;

  const mockVendorProfile = {
    id: 'vendor-uuid-123',
    userId: 'user-uuid-456',
    companyName: 'Test Vendor',
    approvalStatus: 'APPROVED',
    maxConcurrentJobs: 5,
  };

  const mockAssignment = {
    id: 'assignment-uuid-123',
    ticketId: 'ticket-uuid-456',
    vendorId: 'vendor-uuid-123',
    supervisorId: 'supervisor-uuid-789',
    assignmentType: 'VENDOR',
    status: AssignmentStatus.VENDOR_COMPLETED,
    createdAt: new Date('2023-10-01T09:00:00Z'),
    updatedAt: new Date('2023-10-01T12:00:00Z'),
    ticket: {
      id: 'ticket-uuid-456',
      title: 'Plumbing Repair',
      creatorId: 'tenant-uuid-999',
      propertyName: 'Building A',
    },
    vendor: mockVendorProfile,
  };

  const mockInvoice = {
    id: 'invoice-uuid-123',
    invoiceNumber: 'INV-202310-0001',
    ticketId: 'ticket-uuid-456',
    quoteId: 'VENDOR_DIRECT',
    tenantId: 'tenant-uuid-999',
    supervisorId: 'supervisor-uuid-789',
    amount: 150.00,
    status: InvoiceStatus.PAID,
    generatedAt: new Date('2023-10-01T13:00:00Z'),
    paidAt: new Date('2023-10-01T14:00:00Z'),
    dueDate: new Date('2023-10-31'),
    notes: 'Payment for plumbing repair',
    createdAt: new Date('2023-10-01T13:00:00Z'),
    updatedAt: new Date('2023-10-01T14:00:00Z'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VendorPaymentService,
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VendorProfile),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Invoice),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
            count: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<VendorPaymentService>(VendorPaymentService);
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    vendorRepository = module.get<Repository<VendorProfile>>(getRepositoryToken(VendorProfile));
    invoiceRepository = module.get<Repository<Invoice>>(getRepositoryToken(Invoice));
  });

  describe('createPaymentIntent', () => {
    it('should create payment intent successfully', async () => {
      const paymentRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(null); // No existing invoice
      (invoiceRepository.create as jest.Mock).mockReturnValue(mockInvoice);
      (invoiceRepository.save as jest.Mock).mockResolvedValue(mockInvoice);
      (invoiceRepository.update as jest.Mock).mockResolvedValue({});

      // Mock the Stripe payment intent creation
      jest.spyOn(service as any, 'createStripePaymentIntent').mockResolvedValue({
        success: true,
        paymentId: 'pi_123456789',
        status: 'requires_payment_method',
        clientSecret: 'pi_123456789_secret_abcdef',
        message: 'Payment intent created successfully',
      });

      const result = await service.createPaymentIntent(paymentRequest);

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('pi_123456789');
      expect(result.clientSecret).toBeDefined();
      expect(assignmentRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'assignment-uuid-123' },
        relations: ['vendor', 'ticket'],
      });
    });

    it('should reject payment for incomplete assignment', async () => {
      const paymentRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      const incompleteAssignment = {
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(incompleteAssignment);

      const result = await service.createPaymentIntent(paymentRequest);

      expect(result.success).toBe(false);
      expect(result.error).toBe('ASSIGNMENT_NOT_COMPLETED');
      expect(result.message).toContain('must be completed');
    });

    it('should reject duplicate payment for already paid assignment', async () => {
      const paymentRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (invoiceRepository.findOne as jest.Mock).mockResolvedValue({
        ...mockInvoice,
        status: InvoiceStatus.PAID,
      });

      const result = await service.createPaymentIntent(paymentRequest);

      expect(result.success).toBe(false);
      expect(result.error).toBe('PAYMENT_ALREADY_PROCESSED');
      expect(result.message).toContain('already been processed');
    });

    it('should validate payment request data', async () => {
      const invalidRequest = {
        assignmentId: '',
        amount: -50,
        currency: 'INVALID',
        description: '',
      };

      const result = await service.createPaymentIntent(invalidRequest as any);

      expect(result.success).toBe(false);
      expect(result.error).toBe('INVALID_REQUEST');
    });

    it('should handle assignment not found', async () => {
      const paymentRequest = {
        assignmentId: 'non-existent-assignment',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(null);

      const result = await service.createPaymentIntent(paymentRequest);

      expect(result.success).toBe(false);
      expect(result.error).toBe('ASSIGNMENT_NOT_FOUND');
    });

    it('should handle Stripe payment creation failure', async () => {
      const paymentRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(null);
      (invoiceRepository.create as jest.Mock).mockReturnValue(mockInvoice);
      (invoiceRepository.save as jest.Mock).mockResolvedValue(mockInvoice);

      jest.spyOn(service as any, 'createStripePaymentIntent').mockResolvedValue({
        success: false,
        error: 'STRIPE_ERROR',
        message: 'Failed to create payment intent with Stripe',
      });

      const result = await service.createPaymentIntent(paymentRequest);

      expect(result.success).toBe(false);
      expect(result.error).toBe('STRIPE_ERROR');
    });
  });

  describe('handleWebhookEvent', () => {
    it('should handle payment succeeded event', async () => {
      const event = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_123456789',
            metadata: {
              invoiceId: 'invoice-uuid-123',
            },
          },
        },
      };

      jest.spyOn(service as any, 'handlePaymentSuccess').mockResolvedValue(undefined);

      const result = await service.handleWebhookEvent(event);

      expect(result.success).toBe(true);
      expect(service['handlePaymentSuccess']).toHaveBeenCalledWith(event.data.object);
    });

    it('should handle payment failed event', async () => {
      const event = {
        type: 'payment_intent.payment_failed',
        data: {
          object: {
            id: 'pi_123456789',
            metadata: {
              invoiceId: 'invoice-uuid-123',
            },
          },
        },
      };

      jest.spyOn(service as any, 'handlePaymentFailure').mockResolvedValue(undefined);

      const result = await service.handleWebhookEvent(event);

      expect(result.success).toBe(true);
      expect(service['handlePaymentFailure']).toHaveBeenCalledWith(event.data.object);
    });

    it('should ignore unknown event types', async () => {
      const event = {
        type: 'unknown.event',
        data: {
          object: { id: 'test-id' },
        },
      };

      const result = await service.handleWebhookEvent(event);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Webhook event processed successfully');
    });

    it('should handle webhook processing errors', async () => {
      const event = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_123456789',
            metadata: {
              invoiceId: 'invoice-uuid-123',
            },
          },
        },
      };

      jest.spyOn(service as any, 'handlePaymentSuccess').mockRejectedValue(new Error('Database error'));

      const result = await service.handleWebhookEvent(event);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to process webhook event');
    });
  });

  describe('getVendorInvoices', () => {
    it('should retrieve vendor invoices successfully', async () => {
      const vendorId = 'vendor-uuid-123';
      const mockAssignments = [
        { ticketId: 'ticket-uuid-456' },
        { ticketId: 'ticket-uuid-789' },
      ];

      const mockInvoices = [
        { ...mockInvoice, ticketId: 'ticket-uuid-456' },
        { ...mockInvoice, ticketId: 'ticket-uuid-789', id: 'invoice-uuid-456' },
      ];

      (assignmentRepository.find as jest.Mock).mockResolvedValue(mockAssignments);
      (invoiceRepository.find as jest.Mock).mockResolvedValue(mockInvoices);

      const result = await service.getVendorInvoices(vendorId);

      expect(result).toHaveLength(2);
      expect(result[0].ticketId).toBe('ticket-uuid-456');
      expect(result[1].ticketId).toBe('ticket-uuid-789');
      expect(assignmentRepository.find).toHaveBeenCalledWith({
        where: { vendorId, assignmentType: 'VENDOR' },
      });
    });

    it('should return empty array when vendor has no assignments', async () => {
      const vendorId = 'vendor-uuid-no-assignments';

      (assignmentRepository.find as jest.Mock).mockResolvedValue([]);

      const result = await service.getVendorInvoices(vendorId);

      expect(result).toHaveLength(0);
    });
  });

  describe('getVendorEarnings', () => {
    it('should calculate vendor earnings correctly', async () => {
      const vendorId = 'vendor-uuid-123';
      const mockAssignments = [{ ticketId: 'ticket-uuid-456' }];

      const mockInvoices = [
        { ...mockInvoice, status: InvoiceStatus.PAID, amount: 150.00 },
        { ...mockInvoice, status: InvoiceStatus.SENT, amount: 200.00, id: 'invoice-uuid-456' },
        { ...mockInvoice, status: InvoiceStatus.GENERATED, amount: 100.00, id: 'invoice-uuid-789' },
      ];

      (assignmentRepository.find as jest.Mock).mockResolvedValue(mockAssignments);
      (invoiceRepository.find as jest.Mock).mockResolvedValue(mockInvoices);

      const result = await service.getVendorEarnings(vendorId, 'month');

      expect(result.totalEarnings).toBe(150.00); // Only PAID invoices
      expect(result.completedAssignments).toBe(3);
      expect(result.averagePerAssignment).toBe(50.00); // 150 / 3
      expect(result.pendingPayments).toBe(300.00); // SENT + GENERATED
      expect(result.paidPayments).toBe(150.00);
    });

    it('should handle vendor with no invoices', async () => {
      const vendorId = 'vendor-uuid-no-invoices';

      (assignmentRepository.find as jest.Mock).mockResolvedValue([]);
      (invoiceRepository.find as jest.Mock).mockResolvedValue([]);

      const result = await service.getVendorEarnings(vendorId, 'month');

      expect(result.totalEarnings).toBe(0);
      expect(result.completedAssignments).toBe(0);
      expect(result.averagePerAssignment).toBe(0);
      expect(result.pendingPayments).toBe(0);
      expect(result.paidPayments).toBe(0);
    });
  });

  describe('getInvoicePaymentStatus', () => {
    it('should return status for paid invoice', async () => {
      const invoiceId = 'invoice-uuid-123';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue({
        ...mockInvoice,
        status: InvoiceStatus.PAID,
        paidAt: new Date('2023-10-01T14:00:00Z'),
      });

      const result = await service.getInvoicePaymentStatus(invoiceId);

      expect(result.status).toBe('PAID');
      expect(result.paidAt).toBeDefined();
    });

    it('should return status for pending invoice', async () => {
      const invoiceId = 'invoice-uuid-123';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue({
        ...mockInvoice,
        status: InvoiceStatus.SENT,
      });

      const result = await service.getInvoicePaymentStatus(invoiceId);

      expect(result.status).toBe('PENDING');
      expect(result.nextPaymentAttempt).toBeDefined();
    });

    it('should throw error for non-existent invoice', async () => {
      const invoiceId = 'non-existent-invoice';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.getInvoicePaymentStatus(invoiceId)).rejects.toThrow('Invoice not found');
    });
  });

  describe('processRefund', () => {
    it('should process refund successfully', async () => {
      const invoiceId = 'invoice-uuid-123';
      const refundRequest = {
        amount: 50.00,
        reason: 'Customer requested partial refund',
      };

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue({
        ...mockInvoice,
        status: InvoiceStatus.PAID,
      });

      jest.spyOn(service as any, 'processStripeRefund').mockResolvedValue({
        success: true,
        paymentId: 're_123456789',
        status: 'processed',
        message: 'Refund processed successfully',
      });

      (invoiceRepository.update as jest.Mock).mockResolvedValue({});

      const result = await service.processRefund(invoiceId, refundRequest.amount, refundRequest.reason);

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('re_123456789');
      expect(invoiceRepository.update).toHaveBeenCalledWith(invoiceId, {
        status: InvoiceStatus.CANCELLED,
        notes: expect.stringContaining('REFUND PROCESSED'),
      });
    });

    it('should reject refund for unpaid invoice', async () => {
      const invoiceId = 'invoice-uuid-123';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue({
        ...mockInvoice,
        status: InvoiceStatus.GENERATED,
      });

      const result = await service.processRefund(invoiceId, 50.00, 'Test reason');

      expect(result.success).toBe(false);
      expect(result.error).toBe('INVOICE_NOT_PAID');
    });

    it('should reject refund amount exceeding invoice amount', async () => {
      const invoiceId = 'invoice-uuid-123';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(mockInvoice);

      const result = await service.processRefund(invoiceId, 200.00, 'Test reason');

      expect(result.success).toBe(false);
      expect(result.error).toBe('INVALID_AMOUNT');
    });

    it('should handle Stripe refund processing failure', async () => {
      const invoiceId = 'invoice-uuid-123';

      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(mockInvoice);

      jest.spyOn(service as any, 'processStripeRefund').mockResolvedValue({
        success: false,
        error: 'STRIPE_REFUND_ERROR',
        message: 'Failed to process refund with Stripe',
      });

      const result = await service.processRefund(invoiceId, 50.00, 'Test reason');

      expect(result.success).toBe(false);
      expect(result.error).toBe('STRIPE_REFUND_ERROR');
    });
  });

  describe('generateInvoiceNumber', () => {
    it('should generate unique invoice numbers', async () => {
      const date = new Date('2023-10-01');
      jest.spyOn(Date, 'now').mockReturnValue(date.getTime());

      (invoiceRepository.count as jest.Mock)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(10);

      const result1 = await (service as any).generateInvoiceNumber();
      const result2 = await (service as any).generateInvoiceNumber();
      const result3 = await (service as any).generateInvoiceNumber();

      expect(result1).toBe('INV-202310-0001');
      expect(result2).toBe('INV-202310-0006');
      expect(result3).toBe('INV-202310-0011');
    });
  });

  describe('validatePaymentRequest', () => {
    it('should validate correct payment request', () => {
      const validRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      const result = (service as any).validatePaymentRequest(validRequest);

      expect(result).toBe(true);
    });

    it('should reject request with missing assignmentId', () => {
      const invalidRequest = {
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      const result = (service as any).validatePaymentRequest(invalidRequest);

      expect(result).toBe(false);
    });

    it('should reject request with negative amount', () => {
      const invalidRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: -50.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      const result = (service as any).validatePaymentRequest(invalidRequest);

      expect(result).toBe(false);
    });

    it('should reject request with unsupported currency', () => {
      const invalidRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'BTC',
        description: 'Payment for plumbing repair',
      };

      const result = (service as any).validatePaymentRequest(invalidRequest);

      expect(result).toBe(false);
    });

    it('should reject request with empty description', () => {
      const invalidRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: '',
      };

      const result = (service as any).validatePaymentRequest(invalidRequest);

      expect(result).toBe(false);
    });
  });

  describe('Integration Tests', () => {
    it('should handle complete payment flow', async () => {
      const paymentRequest = {
        assignmentId: 'assignment-uuid-123',
        amount: 150.00,
        currency: 'USD',
        description: 'Payment for plumbing repair',
      };

      // Mock assignment lookup
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (invoiceRepository.findOne as jest.Mock).mockResolvedValue(null);
      (invoiceRepository.create as jest.Mock).mockReturnValue(mockInvoice);
      (invoiceRepository.save as jest.Mock).mockResolvedValue(mockInvoice);
      (invoiceRepository.update as jest.Mock).mockResolvedValue({});

      // Mock Stripe payment
      jest.spyOn(service as any, 'createStripePaymentIntent').mockResolvedValue({
        success: true,
        paymentId: 'pi_123456789',
        clientSecret: 'secret_123',
        message: 'Success',
      });

      // Create payment intent
      const paymentResult = await service.createPaymentIntent(paymentRequest);
      expect(paymentResult.success).toBe(true);

      // Mock webhook event processing
      jest.spyOn(service as any, 'handlePaymentSuccess').mockResolvedValue(undefined);

      const webhookEvent = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_123456789',
            metadata: {
              invoiceId: 'invoice-uuid-123',
            },
          },
        },
      };

      const webhookResult = await service.handleWebhookEvent(webhookEvent);
      expect(webhookResult.success).toBe(true);

      // Verify invoice was marked as paid
      expect(invoiceRepository.update).toHaveBeenCalledWith('invoice-uuid-123', {
        status: InvoiceStatus.PAID,
        paidAt: expect.any(Date),
      });
    });
  });
});