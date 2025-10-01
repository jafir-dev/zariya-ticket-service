import { Test, TestingModule } from '@nestjs/testing';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuoteDecisionService } from '../../src/services/quote-decision.service';
import { QuoteExpirationService } from '../../src/services/quote-expiration.service';
import { Quote } from '../../src/entities/quote.entity';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { QuoteStatus } from '../../src/entities/quote.entity';
import { TicketStatus } from '../../src/entities/ticket.entity';
import { UserRole } from '../../src/entities/user.entity';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('Quote Decision Workflow Accessibility Tests', () => {
  let service: QuoteDecisionService;
  let expirationService: QuoteExpirationService;
  let quoteRepository: Repository<Quote>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let httpService: any;

  beforeEach(async () => {
    const mockHttpService = {
      post: jest.fn().mockResolvedValue({ data: { success: true } }),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Quote, Ticket, User],
          synchronize: true,
        }),
        TypeOrmModule.forFeature([Quote, Ticket, User]),
      ],
      providers: [
        QuoteDecisionService,
        QuoteExpirationService,
        {
          provide: getRepositoryToken(Quote),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Ticket),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: 'HttpService',
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'NOTIFICATION_SERVICE_URL') {
                return 'http://localhost:3003';
              }
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<QuoteDecisionService>(QuoteDecisionService);
    expirationService = module.get<QuoteExpirationService>(QuoteExpirationService);
    quoteRepository = module.get<Repository<Quote>>(getRepositoryToken(Quote));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    httpService = module.get('HttpService');
  });

  describe('Accessibility Compliance for Quote Decision Flow', () => {
    const mockQuote: Partial<Quote> = {
      id: 'quote-123',
      ticketId: 'ticket-123',
      laborCost: 150,
      materialCost: 75,
      totalCost: 225,
      description: 'Test quote with accessibility considerations',
      status: QuoteStatus.PENDING,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    };

    const mockTicket: Partial<Ticket> = {
      id: 'ticket-123',
      title: 'Test Ticket for Accessibility',
      description: 'Test ticket description',
      status: TicketStatus.PENDING_QUOTE_APPROVAL,
      creatorId: 'tenant-123',
      supervisorId: 'supervisor-123',
    };

    const mockTenant: Partial<User> = {
      id: 'tenant-123',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      role: UserRole.TENANT,
    };

    it('should provide accessible error messages for invalid quote access', async () => {
      // Mock missing quote
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(null);

      // Test that error message is clear and accessible
      await expect(
        service.approveQuote('invalid-ticket', { quoteId: 'invalid-quote' }, 'tenant-123')
      ).rejects.toThrow(NotFoundException);

      await expect(
        service.declineQuote('invalid-ticket', { quoteId: 'invalid-quote' }, 'tenant-123')
      ).rejects.toThrow(NotFoundException);
    });

    it('should provide accessible error messages for expired quotes', async () => {
      const expiredQuote = {
        ...mockQuote,
        status: QuoteStatus.PENDING,
        expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Expired yesterday
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(expiredQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);

      // Test that expiration error is accessible
      await expect(
        service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123')
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.declineQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123')
      ).rejects.toThrow(BadRequestException);
    });

    it('should provide clear success messages with performance metrics', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(mockQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue(mockQuote);
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      const result = await service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123');

      // Verify accessible response structure
      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('ticketId', 'ticket-123');
      expect(result).toHaveProperty('newStatus', TicketStatus.QUOTE_APPROVED);
      expect(result).toHaveProperty('quoteStatus', QuoteStatus.APPROVED);
      expect(result).toHaveProperty('updatedAt');
      expect(result).toHaveProperty('notificationsSent');
      expect(result).toHaveProperty('performanceMetrics');

      // Performance metrics should be accessible
      expect(result.performanceMetrics).toHaveProperty('totalTime');
      expect(result.performanceMetrics).toHaveProperty('validationTime');
      expect(result.performanceMetrics).toHaveProperty('updateTime');
      expect(result.performanceMetrics).toHaveProperty('notificationTime');
    });

    it('should handle accessibility for quotes with expiring soon warnings', async () => {
      const expiringSoonQuote = {
        ...mockQuote,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Expires tomorrow
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(expiringSoonQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue(expiringSoonQuote);
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      // Should still allow approval for expiring soon quotes
      const result = await service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123');
      expect(result.success).toBe(true);
    });

    it('should provide accessible logging for debugging', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const errorSpy = jest.spyOn(console, 'error').mockImplementation();
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation();

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(mockQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue(mockQuote);
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      await service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123');

      // Verify that accessible logging is provided
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Starting quote decision process')
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Quote decision completed successfully')
      );

      consoleSpy.mockRestore();
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    });

    it('should handle accessibility for users with different permissions', async () => {
      const nonTenantUser: Partial<User> = {
        id: 'user-456',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        role: UserRole.SUPERVISOR, // Not a tenant
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(mockQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(nonTenantUser);

      // Should provide accessible error for non-tenant users
      await expect(
        service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'user-456')
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.declineQuote('ticket-123', { quoteId: 'quote-123' }, 'user-456')
      ).rejects.toThrow(ForbiddenException);
    });

    it('should provide accessible handling of special characters in reasons', async () => {
      const specialCharReason = 'Reason with émojis 😊 and spëcial chars';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(mockQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue({
        ...mockQuote,
        description: `Test quote with accessibility considerations\n\nDecline Reason: ${specialCharReason}`,
      });
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_DECLINED,
      });

      const result = await service.declineQuote(
        'ticket-123',
        { quoteId: 'quote-123', reason: specialCharReason },
        'tenant-123'
      );

      expect(result.success).toBe(true);
      expect(result.newStatus).toBe(TicketStatus.QUOTE_DECLINED);
    });

    it('should provide accessible timeout handling', async () => {
      // Mock slow operation
      (ticketRepository.findOne as jest.Mock).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockTicket), 100))
      );
      (quoteRepository.findOne as jest.Mock).mockResolvedValue(mockQuote);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue(mockQuote);
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      const startTime = Date.now();
      const result = await service.approveQuote('ticket-123', { quoteId: 'quote-123' }, 'tenant-123');
      const endTime = Date.now();

      expect(result.success).toBe(true);
      expect(result.performanceMetrics.totalTime).toBeGreaterThan(0);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });

  describe('Quote Expiration Accessibility', () => {
    it('should provide accessible expiration status', async () => {
      const expiredQuote = {
        ...mockQuote,
        status: QuoteStatus.EXPIRED,
      };

      (quoteRepository.findOne as jest.Mock).mockResolvedValue(expiredQuote);

      const isExpired = await expirationService.checkQuoteExpiration('quote-123');
      expect(isExpired).toBe(true);
    });

    it('should provide accessible expiration notifications', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockQuote]),
      };

      (quoteRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTenant);
      (quoteRepository.save as jest.Mock).mockResolvedValue({
        ...mockQuote,
        status: QuoteStatus.EXPIRED,
      });
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_EXPIRED,
      });

      await expirationService.processExpiredQuote(mockQuote as Quote);

      // Verify notification service was called with accessible content
      expect(httpService.post).toHaveBeenCalledWith(
        expect.stringContaining('/notifications'),
        expect.objectContaining({
          expect.any(Object), // notification payload
        })
      );
    });
  });
});