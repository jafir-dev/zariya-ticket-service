import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuoteDecisionService } from '../src/services/quote-decision.service';
import { Quote } from '../src/entities/quote.entity';
import { Ticket } from '../src/entities/ticket.entity';
import { User } from '../src/entities/user.entity';
import { ApproveQuoteRequest } from '../src/dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../src/dto/decline-quote.dto';
import { QuoteStatus } from '../src/entities/quote.entity';
import { TicketStatus } from '../src/entities/ticket.entity';
import { UserRole } from '../src/entities/user.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';

describe('QuoteDecisionService', () => {
  let service: QuoteDecisionService;
  let quoteRepository: Repository<Quote>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockQuoteRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockTicketRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockHttpService = {
    post: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('http://localhost:3003'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuoteDecisionService,
        {
          provide: getRepositoryToken(Quote),
          useValue: mockQuoteRepository,
        },
        {
          provide: getRepositoryToken(Ticket),
          useValue: mockTicketRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<QuoteDecisionService>(QuoteDecisionService);
    quoteRepository = module.get<Repository<Quote>>(getRepositoryToken(Quote));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);

    jest.clearAllMocks();
  });

  describe('approveQuote', () => {
    it('should successfully approve a quote', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'tenant-123';

      const mockTicket = {
        id: ticketId,
        title: 'Test Ticket',
        creatorId: tenantId,
        supervisorId: 'supervisor-123',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        laborCost: 100,
        materialCost: 50,
        totalCost: 150,
        description: 'Test quote',
        status: QuoteStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUser = {
        id: tenantId,
        name: 'Test Tenant',
        role: UserRole.TENANT,
      };

      const mockSupervisor = {
        id: 'supervisor-123',
        name: 'Test Supervisor',
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);
      mockUserRepository.findOne
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSupervisor);

      mockQuoteRepository.save.mockResolvedValue({
        ...mockQuote,
        status: QuoteStatus.APPROVED,
        approvedAt: new Date(),
        approvedBy: tenantId,
      });

      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      mockHttpService.post.mockReturnValue(of({ data: 'success' }));

      const request: ApproveQuoteRequest = { quoteId };
      const result = await service.approveQuote(ticketId, request, tenantId);

      expect(result.success).toBe(true);
      expect(result.ticketId).toBe(ticketId);
      expect(result.newStatus).toBe(TicketStatus.QUOTE_APPROVED);
      expect(result.quoteStatus).toBe(QuoteStatus.APPROVED);
      expect(result.notificationsSent).toEqual(['email', 'in_app', 'push']);

      expect(mockQuoteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: QuoteStatus.APPROVED,
          approvedAt: expect.any(Date),
          approvedBy: tenantId,
        })
      );

      expect(mockTicketRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: TicketStatus.QUOTE_APPROVED,
        })
      );
    });

    it('should throw NotFoundException when ticket not found', async () => {
      const ticketId = 'non-existent-ticket';
      const quoteId = 'quote-123';
      const tenantId = 'tenant-123';

      mockTicketRepository.findOne.mockResolvedValue(null);

      const request: ApproveQuoteRequest = { quoteId };

      await expect(service.approveQuote(ticketId, request, tenantId))
        .rejects.toThrow('Ticket not found');
    });

    it('should throw NotFoundException when quote not found', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'non-existent-quote';
      const tenantId = 'tenant-123';

      const mockTicket = {
        id: ticketId,
        creatorId: tenantId,
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(null);

      const request: ApproveQuoteRequest = { quoteId };

      await expect(service.approveQuote(ticketId, request, tenantId))
        .rejects.toThrow('Quote not found for this ticket');
    });

    it('should throw BadRequestException when quote is not pending', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'tenant-123';

      const mockTicket = {
        id: ticketId,
        creatorId: tenantId,
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        status: QuoteStatus.APPROVED, // Already approved
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);

      const request: ApproveQuoteRequest = { quoteId };

      await expect(service.approveQuote(ticketId, request, tenantId))
        .rejects.toThrow('Quote can only be approved when in PENDING status');
    });

    it('should throw ForbiddenException when user is not ticket creator', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'different-tenant';

      const mockTicket = {
        id: ticketId,
        creatorId: 'original-tenant', // Different from requester
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        status: QuoteStatus.PENDING,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);

      const request: ApproveQuoteRequest = { quoteId };

      await expect(service.approveQuote(ticketId, request, tenantId))
        .rejects.toThrow('Only the ticket creator can approve quotes');
    });

    it('should throw ForbiddenException when user is not a tenant', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'supervisor-user';

      const mockTicket = {
        id: ticketId,
        creatorId: tenantId,
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        status: QuoteStatus.PENDING,
      };

      const mockUser = {
        id: tenantId,
        role: UserRole.SUPERVISOR, // Not a tenant
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const request: ApproveQuoteRequest = { quoteId };

      await expect(service.approveQuote(ticketId, request, tenantId))
        .rejects.toThrow('Only tenants can approve quotes');
    });
  });

  describe('declineQuote', () => {
    it('should successfully decline a quote with reason', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'tenant-123';
      const reason = 'Too expensive';

      const mockTicket = {
        id: ticketId,
        title: 'Test Ticket',
        creatorId: tenantId,
        supervisorId: 'supervisor-123',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        laborCost: 100,
        materialCost: 50,
        totalCost: 150,
        description: 'Test quote',
        status: QuoteStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUser = {
        id: tenantId,
        name: 'Test Tenant',
        role: UserRole.TENANT,
      };

      const mockSupervisor = {
        id: 'supervisor-123',
        name: 'Test Supervisor',
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);
      mockUserRepository.findOne
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSupervisor);

      mockQuoteRepository.save.mockResolvedValue({
        ...mockQuote,
        status: QuoteStatus.DECLINED,
        approvedAt: new Date(),
        approvedBy: tenantId,
        description: `Test quote\n\nDecline Reason: ${reason}`,
      });

      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_DECLINED,
      });

      mockHttpService.post.mockReturnValue(of({ data: 'success' }));

      const request: DeclineQuoteRequest = { quoteId, reason };
      const result = await service.declineQuote(ticketId, request, tenantId);

      expect(result.success).toBe(true);
      expect(result.ticketId).toBe(ticketId);
      expect(result.newStatus).toBe(TicketStatus.QUOTE_DECLINED);
      expect(result.quoteStatus).toBe(QuoteStatus.DECLINED);
      expect(result.notificationsSent).toEqual(['email', 'in_app', 'push']);

      expect(mockQuoteRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: QuoteStatus.DECLINED,
          approvedAt: expect.any(Date),
          approvedBy: tenantId,
          description: expect.stringContaining('Decline Reason: ' + reason),
        })
      );
    });
  });

  describe('sendDecisionNotifications', () => {
    it('should handle notification service errors gracefully', async () => {
      const ticketId = 'ticket-123';
      const quoteId = 'quote-123';
      const tenantId = 'tenant-123';

      const mockTicket = {
        id: ticketId,
        title: 'Test Ticket',
        creatorId: tenantId,
        supervisorId: 'supervisor-123',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
      };

      const mockQuote = {
        id: quoteId,
        ticketId,
        laborCost: 100,
        materialCost: 50,
        totalCost: 150,
        description: 'Test quote',
        status: QuoteStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUser = {
        id: tenantId,
        name: 'Test Tenant',
        role: UserRole.TENANT,
      };

      const mockSupervisor = {
        id: 'supervisor-123',
        name: 'Test Supervisor',
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);
      mockUserRepository.findOne
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(mockSupervisor);

      mockQuoteRepository.save.mockResolvedValue({
        ...mockQuote,
        status: QuoteStatus.APPROVED,
        approvedAt: new Date(),
        approvedBy: tenantId,
      });

      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      });

      // Simulate notification service error
      mockHttpService.post.mockReturnValue(throwError(() => new Error('Notification service failed')));

      const request: ApproveQuoteRequest = { quoteId };
      const result = await service.approveQuote(ticketId, request, tenantId);

      // Should still complete the quote approval despite notification error
      expect(result.success).toBe(true);
      expect(result.quoteStatus).toBe(QuoteStatus.APPROVED);
      expect(result.notificationsSent).toEqual([]); // No notifications sent due to error
    });
  });
});