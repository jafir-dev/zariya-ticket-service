import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AppModule } from '../../src/app.module';
import { Quote } from '../../src/entities/quote.entity';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { TicketStatus, UserRole } from '../../src/entities/ticket.entity';
import { JwtService } from '@nestjs/jwt';

describe('QuoteCreationE2E', () => {
  let app: INestApplication;
  let quoteRepository: Repository<Quote>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let jwtService: JwtService;
  let supervisorToken: string;
  let tenantToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Quote, Ticket, User],
          synchronize: true,
        }),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    quoteRepository = moduleFixture.get<Repository<Quote>>(getRepositoryToken(Quote));
    ticketRepository = moduleFixture.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    jwtService = moduleFixture.get<JwtService>(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database
    await quoteRepository.clear();
    await ticketRepository.clear();
    await userRepository.clear();

    // Create test users
    const supervisor = userRepository.create({
      id: 'supervisor-1',
      email: 'supervisor@test.com',
      firstName: 'John',
      lastName: 'Doe',
      role: UserRole.SUPERVISOR,
    });

    const tenant = userRepository.create({
      id: 'tenant-1',
      email: 'tenant@test.com',
      firstName: 'Jane',
      lastName: 'Smith',
      role: UserRole.TENANT,
    });

    await userRepository.save([supervisor, tenant]);

    // Generate JWT tokens
    supervisorToken = jwtService.sign({
      userId: supervisor.id,
      email: supervisor.email,
      role: supervisor.role,
    });

    tenantToken = jwtService.sign({
      userId: tenant.id,
      email: tenant.email,
      role: tenant.role,
    });
  });

  describe('POST /tickets/:id/quote', () => {
    let ticket: Ticket;

    beforeEach(async () => {
      // Create a test ticket
      ticket = ticketRepository.create({
        id: 'ticket-1',
        title: 'Leaking Faucet',
        description: 'Kitchen faucet is leaking',
        status: TicketStatus.ASSIGNED,
        priority: 'MEDIUM',
        creatorId: 'tenant-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Building',
        unitNumber: '101',
      });

      await ticketRepository.save(ticket);
    });

    it('should create quote successfully with valid supervisor token', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Replace faucet and install new seals',
      };

      const response = await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.laborCost).toBe(100.00);
      expect(response.body.data.materialCost).toBe(50.00);
      expect(response.body.data.totalCost).toBe(150.00);
      expect(response.body.data.status).toBe('PENDING');

      // Verify quote was saved to database
      const savedQuote = await quoteRepository.findOne({
        where: { ticketId: ticket.id },
      });
      expect(savedQuote).toBeDefined();
      expect(savedQuote!.laborCost).toBe(100.00);
    });

    it('should return 401 without authentication', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .send(quoteData)
        .expect(401);
    });

    it('should return 403 for non-supervisor user', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send(quoteData)
        .expect(403);
    });

    it('should validate input data', async () => {
      const invalidQuoteData = {
        laborCost: -100.00, // Negative cost
        materialCost: 50.00,
        description: 'Short', // Too short description
      };

      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(invalidQuoteData)
        .expect(400);
    });

    it('should return 404 for non-existent ticket', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      await request(app.getHttpServer())
        .post('/tickets/non-existent-ticket/quote')
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(404);
    });

    it('should prevent duplicate quotes', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'First quote',
      };

      // Create first quote
      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(201);

      // Try to create second quote
      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(400);
    });

    it('should update ticket status to PENDING_QUOTE_APPROVAL', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      await request(app.getHttpServer())
        .post(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(201);

      // Verify ticket status was updated
      const updatedTicket = await ticketRepository.findOne({
        where: { id: ticket.id },
      });
      expect(updatedTicket!.status).toBe(TicketStatus.PENDING_QUOTE_APPROVAL);
    });

    it('should enforce rate limiting', async () => {
      const quoteData = {
        laborCost: 100.00,
        materialCost: 50.00,
        description: 'Test quote',
      };

      // Create another ticket for testing rate limiting
      const ticket2 = ticketRepository.create({
        id: 'ticket-2',
        title: 'Another Ticket',
        description: 'Another ticket for testing',
        status: TicketStatus.ASSIGNED,
        priority: 'MEDIUM',
        creatorId: 'tenant-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Building',
      });

      await ticketRepository.save(ticket2);

      // Make multiple requests quickly to trigger rate limiting
      const requests = Array(11).fill(null).map(() =>
        request(app.getHttpServer())
          .post(`/tickets/${ticket2.id}/quote`)
          .set('Authorization', `Bearer ${supervisorToken}`)
          .send(quoteData)
      );

      const responses = await Promise.all(requests);

      // At least one request should be rate limited (429)
      const rateLimitedResponses = responses.filter(r => r.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('GET /tickets/:id/quote', () => {
    let ticket: Ticket;
    let quote: Quote;

    beforeEach(async () => {
      // Create test ticket
      ticket = ticketRepository.create({
        id: 'ticket-1',
        title: 'Test Ticket',
        description: 'Test description',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
        priority: 'MEDIUM',
        creatorId: 'tenant-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Building',
      });

      await ticketRepository.save(ticket);

      // Create test quote
      quote = quoteRepository.create({
        id: 'quote-1',
        ticketId: ticket.id,
        laborCost: 100.00,
        materialCost: 50.00,
        totalCost: 150.00,
        description: 'Test quote',
        status: 'PENDING',
      });

      await quoteRepository.save(quote);
    });

    it('should retrieve quote successfully for authorized user', async () => {
      const response = await request(app.getHttpServer())
        .get(`/tickets/${ticket.id}/quote`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(quote.id);
      expect(response.body.data.laborCost).toBe(100.00);
      expect(response.body.data.materialCost).toBe(50.00);
      expect(response.body.data.totalCost).toBe(150.00);
    });

    it('should return 404 for non-existent quote', async () => {
      const ticketWithoutQuote = ticketRepository.create({
        id: 'ticket-2',
        title: 'Ticket without quote',
        description: 'Test description',
        status: TicketStatus.ASSIGNED,
        priority: 'MEDIUM',
        creatorId: 'tenant-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Building',
      });

      await ticketRepository.save(ticketWithoutQuote);

      await request(app.getHttpServer())
        .get(`/tickets/${ticketWithoutQuote.id}/quote`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .expect(404);
    });

    it('should return 401 without authentication', async () => {
      await request(app.getHttpServer())
        .get(`/tickets/${ticket.id}/quote`)
        .expect(401);
    });
  });

  describe('Quote Creation Workflow', () => {
    it('should handle complete quote creation workflow', async () => {
      // Create initial ticket
      const initialTicket = ticketRepository.create({
        id: 'workflow-ticket',
        title: 'Workflow Test Ticket',
        description: 'Ticket for workflow testing',
        status: TicketStatus.ASSIGNED,
        priority: 'HIGH',
        creatorId: 'tenant-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Workflow Building',
      });

      await ticketRepository.save(initialTicket);

      // Step 1: Create quote as supervisor
      const quoteData = {
        laborCost: 200.00,
        materialCost: 75.50,
        description: 'Complete workflow test quote with comprehensive description',
      };

      const createResponse = await request(app.getHttpServer())
        .post(`/tickets/${initialTicket.id}/quote`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send(quoteData)
        .expect(201);

      // Verify quote creation
      expect(createResponse.body.success).toBe(true);
      expect(createResponse.body.data.totalCost).toBe(275.50);

      // Step 2: Verify ticket status change
      const updatedTicket = await ticketRepository.findOne({
        where: { id: initialTicket.id },
      });
      expect(updatedTicket!.status).toBe(TicketStatus.PENDING_QUOTE_APPROVAL);

      // Step 3: Retrieve quote as tenant
      const getResponse = await request(app.getHttpServer())
        .get(`/tickets/${initialTicket.id}/quote`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .expect(200);

      expect(getResponse.body.success).toBe(true);
      expect(getResponse.body.data.description).toBe(quoteData.description);

      // Step 4: Verify quote exists in database
      const savedQuote = await quoteRepository.findOne({
        where: { ticketId: initialTicket.id },
      });
      expect(savedQuote).toBeDefined();
      expect(savedQuote!.laborCost).toBe(200.00);
      expect(savedQuote!.materialCost).toBe(75.50);
      expect(savedQuote!.totalCost).toBe(275.50);
    });
  });
});