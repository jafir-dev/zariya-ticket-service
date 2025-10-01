import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuoteService } from '../../src/services/quote.service';
import { TicketService } from '../../src/services/ticket.service';
import { Quote } from '../../src/entities/quote.entity';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { CreateQuoteRequest } from '../../src/dto/create-quote.dto';
import { CreateTicketDto } from '../../src/dto/create-ticket.dto';
import { TicketStatus, UserRole } from '../../src/entities/ticket.entity';

describe('QuoteWorkflowIntegration', () => {
  let app: INestApplication;
  let quoteService: QuoteService;
  let ticketService: TicketService;
  let quoteRepository: Repository<Quote>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Quote, Ticket, User],
          synchronize: true,
        }),
        TypeOrmModule.forFeature([Quote, Ticket, User]),
      ],
      providers: [QuoteService, TicketService],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    quoteService = moduleFixture.get<QuoteService>(QuoteService);
    ticketService = moduleFixture.get<TicketService>(TicketService);
    quoteRepository = moduleFixture.get<Repository<Quote>>(getRepositoryToken(Quote));
    ticketRepository = moduleFixture.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await quoteRepository.clear();
    await ticketRepository.clear();
    await userRepository.clear();
  });

  describe('Complete Quote Creation Workflow', () => {
    let supervisor: User;
    let tenant: User;
    let ticket: Ticket;

    beforeEach(async () => {
      // Create test users
      supervisor = userRepository.create({
        id: 'supervisor-1',
        email: 'supervisor@test.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.SUPERVISOR,
      });

      tenant = userRepository.create({
        id: 'tenant-1',
        email: 'tenant@test.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: UserRole.TENANT,
      });

      await userRepository.save([supervisor, tenant]);

      // Create test ticket
      const createTicketDto: CreateTicketDto = {
        title: 'Leaking Faucet',
        description: 'Kitchen faucet is leaking',
        priority: 'MEDIUM',
        category: 'Plumbing',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Building',
          unitNumber: '101',
        },
      };

      ticket = await ticketService.create(createTicketDto, tenant.id);
    });

    it('should create quote and update ticket status correctly', async () => {
      const quoteRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Replace faucet and install new seals',
      };

      // Create quote
      const quote = await quoteService.createQuote(ticket.id, quoteRequest, supervisor.id);

      // Verify quote was created
      expect(quote.id).toBeDefined();
      expect(quote.ticketId).toBe(ticket.id);
      expect(quote.laborCost).toBe(100.00);
      expect(quote.materialCost).toBe(50.00);
      expect(quote.totalCost).toBe(150.00);
      expect(quote.status).toBe('PENDING');

      // Verify ticket status was updated
      const updatedTicket = await ticketRepository.findOne({
        where: { id: ticket.id },
      });

      expect(updatedTicket.status).toBe(TicketStatus.PENDING_QUOTE_APPROVAL);

      // Verify quote can be retrieved
      const retrievedQuote = await quoteService.getQuote(ticket.id, tenant.id);
      expect(retrievedQuote.id).toBe(quote.id);
      expect(retrievedQuote.ticketId).toBe(ticket.id);
    });

    it('should prevent duplicate quotes for same ticket', async () => {
      const quoteRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'First quote',
      };

      // Create first quote
      await quoteService.createQuote(ticket.id, quoteRequest, supervisor.id);

      // Try to create second quote
      const secondQuoteRequest: CreateQuoteRequest = {
        laborCost: 150.00,
        materialCost: 75.00,
        description: 'Second quote',
      };

      await expect(quoteService.createQuote(ticket.id, secondQuoteRequest, supervisor.id))
        .rejects.toThrow('A quote already exists for this ticket');
    });

    it('should enforce supervisor ownership', async () => {
      const otherSupervisor = userRepository.create({
        id: 'other-supervisor',
        email: 'other@test.com',
        firstName: 'Other',
        lastName: 'Supervisor',
        role: UserRole.SUPERVISOR,
      });

      await userRepository.save(otherSupervisor);

      const quoteRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Unauthorized quote',
      };

      await expect(quoteService.createQuote(ticket.id, quoteRequest, otherSupervisor.id))
        .rejects.toThrow('You can only create quotes for tickets you supervise');
    });

    it('should validate ticket status for quote creation', async () => {
      // Update ticket to completed status
      ticket.status = TicketStatus.COMPLETED;
      await ticketRepository.save(ticket);

      const quoteRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Quote for completed ticket',
      };

      await expect(quoteService.createQuote(ticket.id, quoteRequest, supervisor.id))
        .rejects.toThrow('Quote creation only allowed for tickets with status: ASSIGNED, IN_PROGRESS');
    });

    it('should handle access control for quote retrieval', async () => {
      const unauthorizedUser = userRepository.create({
        id: 'unauthorized',
        email: 'unauthorized@test.com',
        firstName: 'Unauthorized',
        lastName: 'User',
        role: UserRole.TENANT,
      });

      await userRepository.save(unauthorizedUser);

      const quoteRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      // Create quote
      await quoteService.createQuote(ticket.id, quoteRequest, supervisor.id);

      // Try to access quote with unauthorized user
      await expect(quoteService.getQuote(ticket.id, unauthorizedUser.id))
        .rejects.toThrow('You do not have permission to view this quote');
    });
  });

  describe('Quote Validation and Business Rules', () => {
    let supervisor: User;
    let tenant: User;
    let ticket: Ticket;

    beforeEach(async () => {
      supervisor = userRepository.create({
        id: 'supervisor-1',
        email: 'supervisor@test.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.SUPERVISOR,
      });

      tenant = userRepository.create({
        id: 'tenant-1',
        email: 'tenant@test.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: UserRole.TENANT,
      });

      await userRepository.save([supervisor, tenant]);

      const createTicketDto: CreateTicketDto = {
        title: 'Test Ticket',
        description: 'Test description',
        priority: 'MEDIUM',
        category: 'Maintenance',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Building',
        },
      };

      ticket = await ticketService.create(createTicketDto, tenant.id);
    });

    it('should validate cost inputs', async () => {
      const invalidQuoteRequest: CreateQuoteRequest = {
        laborCost: -100.00, // Negative cost
        materialCost: 50.00,
        description: 'Invalid quote',
      };

      await expect(quoteService.createQuote(ticket.id, invalidQuoteRequest, supervisor.id))
        .rejects.toThrow(); // Should fail validation
    });

    it('should validate description length', async () => {
      const shortDescriptionRequest: CreateQuoteRequest = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Short', // Too short
      };

      await expect(quoteService.createQuote(ticket.id, shortDescriptionRequest, supervisor.id))
        .rejects.toThrow(); // Should fail validation
    });
  });
});