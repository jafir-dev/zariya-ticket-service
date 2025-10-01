import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuoteService } from '../../src/services/quote.service';
import { Quote } from '../../src/entities/quote.entity';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { CreateQuoteRequest } from '../../src/dto/create-quote.dto';
import { UserRole, TicketStatus } from '../../src/entities/ticket.entity';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

describe('QuoteService', () => {
  let service: QuoteService;
  let quoteRepository: Repository<Quote>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockTicketRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockQuoteRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuoteService,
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
      ],
    }).compile();

    service = module.get<QuoteService>(QuoteService);
    quoteRepository = module.get<Repository<Quote>>(getRepositoryToken(Quote));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  describe('createQuote', () => {
    const mockTicket: Ticket = {
      id: 'ticket-1',
      title: 'Test Ticket',
      supervisorId: 'supervisor-1',
      status: TicketStatus.ASSIGNED,
      creatorId: 'tenant-1',
      propertyId: 'property-1',
      propertyName: 'Test Property',
    } as Ticket;

    const mockSupervisor: User = {
      id: 'supervisor-1',
      email: 'supervisor@test.com',
      role: UserRole.SUPERVISOR,
    } as User;

    const mockCreateQuoteRequest: CreateQuoteRequest = {
      laborCost: 100.00,
      materialCost: 50.00,
      description: 'Test quote description',
    };

    it('should successfully create a quote', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockSupervisor);
      mockQuoteRepository.findOne.mockResolvedValue(null);

      const createdQuote = {
        id: 'quote-1',
        ticketId: 'ticket-1',
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
        description: 'Test quote description',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuoteRepository.create.mockReturnValue(createdQuote);
      mockQuoteRepository.save.mockResolvedValue(createdQuote);
      mockTicketRepository.save.mockResolvedValue({ ...mockTicket, status: TicketStatus.PENDING_QUOTE_APPROVAL });

      const result = await service.createQuote('ticket-1', mockCreateQuoteRequest, 'supervisor-1');

      expect(result).toEqual({
        id: 'quote-1',
        ticketId: 'ticket-1',
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
        description: 'Test quote description',
        status: 'PENDING',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });

      expect(mockTicketRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: TicketStatus.PENDING_QUOTE_APPROVAL })
      );
    });

    it('should throw NotFoundException when ticket does not exist', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.createQuote('invalid-ticket', mockCreateQuoteRequest, 'supervisor-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when supervisor does not own the ticket', async () => {
      const unauthorizedTicket = { ...mockTicket, supervisorId: 'different-supervisor' };
      mockTicketRepository.findOne.mockResolvedValue(unauthorizedTicket);

      await expect(service.createQuote('ticket-1', mockCreateQuoteRequest, 'supervisor-1'))
        .rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when ticket status does not allow quote creation', async () => {
      const invalidStatusTicket = { ...mockTicket, status: TicketStatus.NEW };
      mockTicketRepository.findOne.mockResolvedValue(invalidStatusTicket);

      await expect(service.createQuote('ticket-1', mockCreateQuoteRequest, 'supervisor-1'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when quote already exists for ticket', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockSupervisor);
      mockQuoteRepository.findOne.mockResolvedValue({ id: 'existing-quote' } as Quote);

      await expect(service.createQuote('ticket-1', mockCreateQuoteRequest, 'supervisor-1'))
        .rejects.toThrow(BadRequestException);
    });

    it('should calculate total cost correctly', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockSupervisor);
      mockQuoteRepository.findOne.mockResolvedValue(null);

      const createdQuote = {
        id: 'quote-1',
        ticketId: 'ticket-1',
        laborCost: 200.50,
        materialCost: 75.25,
        totalCost: 275.75,
        description: 'Test quote description',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockQuoteRepository.create.mockReturnValue(createdQuote);
      mockQuoteRepository.save.mockResolvedValue(createdQuote);
      mockTicketRepository.save.mockResolvedValue({ ...mockTicket, status: TicketStatus.PENDING_QUOTE_APPROVAL });

      const result = await service.createQuote('ticket-1', {
        laborCost: 200.50,
        materialCost: 75.25,
        description: 'Test quote description',
      }, 'supervisor-1');

      expect(result.totalCost).toBe(275.75);
    });
  });

  describe('getQuote', () => {
    const mockTicket: Ticket = {
      id: 'ticket-1',
      creatorId: 'tenant-1',
      supervisorId: 'supervisor-1',
      assigneeId: 'technician-1',
    } as Ticket;

    const mockQuote: Quote = {
      id: 'quote-1',
      ticketId: 'ticket-1',
      laborCost: 100.00,
      materialCost: 50.00,
      totalCost: 150.00,
      description: 'Test quote',
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Quote;

    it('should return quote when user has access', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);

      const mockUser = { id: 'tenant-1', role: UserRole.TENANT } as User;
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.getQuote('ticket-1', 'tenant-1');

      expect(result).toEqual({
        id: 'quote-1',
        ticketId: 'ticket-1',
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
        description: 'Test quote',
        status: 'PENDING',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('should throw NotFoundException when ticket does not exist', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.getQuote('invalid-ticket', 'user-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when quote does not exist', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(null);

      await expect(service.getQuote('ticket-1', 'tenant-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should allow access for admin user', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockQuoteRepository.findOne.mockResolvedValue(mockQuote);

      const adminUser = { id: 'admin-1', role: UserRole.ADMIN } as User;
      mockUserRepository.findOne.mockResolvedValue(adminUser);

      const result = await service.getQuote('ticket-1', 'admin-1');
      expect(result).toBeDefined();
    });
  });
});