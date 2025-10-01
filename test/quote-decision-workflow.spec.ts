import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppModule } from '../src/app.module';
import { Quote } from '../src/entities/quote.entity';
import { Ticket } from '../src/entities/ticket.entity';
import { User } from '../src/entities/user.entity';
import { QuoteStatus } from '../src/entities/quote.entity';
import { TicketStatus } from '../src/entities/ticket.entity';
import { UserRole } from '../src/entities/user.entity';
import { Repository } from 'typeorm';
import * as request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('QuoteDecisionWorkflow (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let ticketRepository: Repository<Ticket>;
  let quoteRepository: Repository<Quote>;
  let userRepository: Repository<User>;
  let jwtService: JwtService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        'JWT_SECRET': 'test-secret',
        'JWT_EXPIRES_IN': '1d',
        'DB_HOST': 'localhost',
        'DB_PORT': 3306,
        'DB_USER': 'root',
        'DB_PASSWORD': '',
        'DB_NAME': 'test_zariya_tickets',
        'NOTIFICATION_SERVICE_URL': 'http://localhost:3003',
      };
      return config[key];
    }),
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
        }),
        TypeOrmModule.forRoot({
          type: 'mysql',
          host: 'localhost',
          port: 3306,
          username: 'root',
          password: '',
          database: 'test_zariya_tickets',
          entities: [Ticket, Quote, User],
          synchronize: true, // Only for testing
        }),
        AppModule,
      ],
    })
      .overrideProvider(ConfigService)
      .useValue(mockConfigService)
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    ticketRepository = moduleRef.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    quoteRepository = moduleRef.get<Repository<Quote>>(getRepositoryToken(Quote));
    userRepository = moduleRef.get<Repository<User>>(getRepositoryToken(User));
    jwtService = moduleRef.get<JwtService>(JwtService);
  });

  beforeEach(async () => {
    // Clean up database before each test
    await quoteRepository.delete({});
    await ticketRepository.delete({});
    await userRepository.delete({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Complete Quote Decision Workflow', () => {
    let tenantUser: User;
    let supervisorUser: User;
    let ticket: Ticket;
    let quote: Quote;
    let tenantToken: string;
    let supervisorToken: string;

    beforeEach(async () => {
      // Create test users
      tenantUser = userRepository.create({
        name: 'Test Tenant',
        email: 'tenant@example.com',
        password: 'hashedPassword',
        role: UserRole.TENANT,
        propertyId: 'property-123',
      });

      supervisorUser = userRepository.create({
        name: 'Test Supervisor',
        email: 'supervisor@example.com',
        password: 'hashedPassword',
        role: UserRole.SUPERVISOR,
        propertyId: 'property-123',
      });

      await userRepository.save([tenantUser, supervisorUser]);

      // Generate JWT tokens
      tenantToken = jwtService.sign({
        userId: tenantUser.id,
        email: tenantUser.email,
        role: tenantUser.role,
      });

      supervisorToken = jwtService.sign({
        userId: supervisorUser.id,
        email: supervisorUser.email,
        role: supervisorUser.role,
      });

      // Create a ticket
      ticket = ticketRepository.create({
        title: 'Test Ticket for Quote',
        description: 'Test description',
        creatorId: tenantUser.id,
        supervisorId: supervisorUser.id,
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
        propertyId: 'property-123',
        category: 'PLUMBING',
        priority: 'MEDIUM',
      });

      await ticketRepository.save(ticket);

      // Create a quote
      quote = quoteRepository.create({
        ticketId: ticket.id,
        laborCost: 100,
        materialCost: 50,
        totalCost: 150,
        description: 'Test quote for plumbing repair',
        status: QuoteStatus.PENDING,
      });

      await quoteRepository.save(quote);
    });

    it('should allow tenant to approve a quote and update statuses', async () => {
      // Act: Approve the quote
      const approveResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: quote.id,
        })
        .expect(200);

      // Assert response structure
      expect(approveResponse.body.success).toBe(true);
      expect(approveResponse.body.data.ticketId).toBe(ticket.id);
      expect(approveResponse.body.data.newStatus).toBe(TicketStatus.QUOTE_APPROVED);
      expect(approveResponse.body.data.quoteStatus).toBe(QuoteStatus.APPROVED);
      expect(approveResponse.body.data.notificationsSent).toEqual(
        expect.arrayContaining(['email', 'in_app', 'push'])
      );

      // Assert database changes
      const updatedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(updatedQuote.status).toBe(QuoteStatus.APPROVED);
      expect(updatedQuote.approvedAt).toBeInstanceOf(Date);
      expect(updatedQuote.approvedBy).toBe(tenantUser.id);

      const updatedTicket = await ticketRepository.findOne({
        where: { id: ticket.id },
      });

      expect(updatedTicket.status).toBe(TicketStatus.QUOTE_APPROVED);

      // Assert quote cannot be approved again
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: quote.id,
        })
        .expect(400);
    });

    it('should allow tenant to decline a quote with reason and update statuses', async () => {
      const declineReason = 'The quote is too expensive for my budget';

      // Act: Decline the quote
      const declineResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: quote.id,
          reason: declineReason,
        })
        .expect(200);

      // Assert response structure
      expect(declineResponse.body.success).toBe(true);
      expect(declineResponse.body.data.ticketId).toBe(ticket.id);
      expect(declineResponse.body.data.newStatus).toBe(TicketStatus.QUOTE_DECLINED);
      expect(declineResponse.body.data.quoteStatus).toBe(QuoteStatus.DECLINED);
      expect(declineResponse.body.data.notificationsSent).toEqual(
        expect.arrayContaining(['email', 'in_app', 'push'])
      );

      // Assert database changes
      const updatedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(updatedQuote.status).toBe(QuoteStatus.DECLINED);
      expect(updatedQuote.approvedAt).toBeInstanceOf(Date);
      expect(updatedQuote.approvedBy).toBe(tenantUser.id);
      expect(updatedQuote.description).toContain(declineReason);

      const updatedTicket = await ticketRepository.findOne({
        where: { id: ticket.id },
      });

      expect(updatedTicket.status).toBe(TicketStatus.QUOTE_DECLINED);

      // Assert quote cannot be declined again
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: quote.id,
          reason: 'Another reason',
        })
        .expect(400);
    });

    it('should prevent non-tenant users from making quote decisions', async () => {
      // Act & Assert: Supervisor should not be able to approve quote
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send({
          quoteId: quote.id,
        })
        .expect(403);

      // Act & Assert: Supervisor should not be able to decline quote
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send({
          quoteId: quote.id,
          reason: 'Not allowed',
        })
        .expect(403);

      // Assert quote status remains unchanged
      const unchangedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(unchangedQuote.status).toBe(QuoteStatus.PENDING);
    });

    it('should prevent users from making decisions on other users\' quotes', async () => {
      // Create another tenant
      const otherTenant = userRepository.create({
        name: 'Other Tenant',
        email: 'other@example.com',
        password: 'hashedPassword',
        role: UserRole.TENANT,
        propertyId: 'property-456',
      });

      await userRepository.save(otherTenant);

      const otherTenantToken = jwtService.sign({
        userId: otherTenant.id,
        email: otherTenant.email,
        role: otherTenant.role,
      });

      // Act & Assert: Other tenant should not be able to approve quote
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${otherTenantToken}`)
        .send({
          quoteId: quote.id,
        })
        .expect(403);

      // Act & Assert: Other tenant should not be able to decline quote
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .set('Authorization', `Bearer ${otherTenantToken}`)
        .send({
          quoteId: quote.id,
          reason: 'Not my quote',
        })
        .expect(403);

      // Assert quote status remains unchanged
      const unchangedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(unchangedQuote.status).toBe(QuoteStatus.PENDING);
    });

    it('should validate quote ownership before decision', async () => {
      // Create another ticket and quote
      const otherTicket = ticketRepository.create({
        title: 'Other Ticket',
        description: 'Other description',
        creatorId: tenantUser.id,
        supervisorId: supervisorUser.id,
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
        propertyId: 'property-123',
        category: 'ELECTRICAL',
        priority: 'HIGH',
      });

      await ticketRepository.save(otherTicket);

      const otherQuote = quoteRepository.create({
        ticketId: otherTicket.id,
        laborCost: 200,
        materialCost: 100,
        totalCost: 300,
        description: 'Other quote',
        status: QuoteStatus.PENDING,
      });

      await quoteRepository.save(otherQuote);

      // Act & Assert: Should not allow approving quote from different ticket
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: otherQuote.id, // Quote from different ticket
        })
        .expect(404);

      // Assert quote status remains unchanged
      const unchangedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(unchangedQuote.status).toBe(QuoteStatus.PENDING);
    });

    it('should handle quote decision without decline reason', async () => {
      // Act: Decline the quote without reason
      const declineResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          quoteId: quote.id,
          // No reason provided
        })
        .expect(200);

      // Assert response structure
      expect(declineResponse.body.success).toBe(true);
      expect(declineResponse.body.data.quoteStatus).toBe(QuoteStatus.DECLINED);

      // Assert database changes
      const updatedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(updatedQuote.status).toBe(QuoteStatus.DECLINED);
      expect(updatedQuote.description).not.toContain('Decline Reason:'); // No reason added
    });

    it('should rate limit quote decision requests', async () => {
      // Act: Send multiple approve requests rapidly
      const promises = [];
      for (let i = 0; i < 15; i++) {
        promises.push(
          request(app.getHttpServer())
            .put(`/tickets/${ticket.id}/quote/approve`)
            .set('Authorization', `Bearer ${tenantToken}`)
            .send({
              quoteId: quote.id,
            })
        );
      }

      const responses = await Promise.all(promises);

      // Assert: Some requests should be rate limited
      const tooManyRequests = responses.filter(response => response.status === 429);
      expect(tooManyRequests.length).toBeGreaterThan(0);

      // Assert: Only one request should succeed
      const successfulRequests = responses.filter(response => response.status === 200);
      expect(successfulRequests.length).toBeLessThan(2);
    });

    it('should require authentication for quote decisions', async () => {
      // Act & Assert: Should require authentication for approve
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .send({
          quoteId: quote.id,
        })
        .expect(401);

      // Act & Assert: Should require authentication for decline
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/decline`)
        .send({
          quoteId: quote.id,
          reason: 'No auth',
        })
        .expect(401);

      // Assert quote status remains unchanged
      const unchangedQuote = await quoteRepository.findOne({
        where: { id: quote.id },
      });

      expect(unchangedQuote.status).toBe(QuoteStatus.PENDING);
    });
  });

  describe('Quote Decision Edge Cases', () => {
    it('should handle non-existent quote', async () => {
      // Create a user and token
      const tenantUser = userRepository.create({
        name: 'Test Tenant',
        email: 'tenant@example.com',
        password: 'hashedPassword',
        role: UserRole.TENANT,
        propertyId: 'property-123',
      });

      await userRepository.save(tenantUser);

      const token = jwtService.sign({
        userId: tenantUser.id,
        email: tenantUser.email,
        role: tenantUser.role,
      });

      // Create a ticket
      const ticket = ticketRepository.create({
        title: 'Test Ticket',
        description: 'Test description',
        creatorId: tenantUser.id,
        supervisorId: 'supervisor-123',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
        propertyId: 'property-123',
        category: 'PLUMBING',
        priority: 'MEDIUM',
      });

      await ticketRepository.save(ticket);

      // Act & Assert: Should return 404 for non-existent quote
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          quoteId: 'non-existent-quote-id',
        })
        .expect(404);
    });

    it('should handle non-existent ticket', async () => {
      // Create a user and token
      const tenantUser = userRepository.create({
        name: 'Test Tenant',
        email: 'tenant@example.com',
        password: 'hashedPassword',
        role: UserRole.TENANT,
        propertyId: 'property-123',
      });

      await userRepository.save(tenantUser);

      const token = jwtService.sign({
        userId: tenantUser.id,
        email: tenantUser.email,
        role: tenantUser.role,
      });

      // Act & Assert: Should return 404 for non-existent ticket
      await request(app.getHttpServer())
        .put('/tickets/non-existent-ticket/quote/approve')
        .set('Authorization', `Bearer ${token}`)
        .send({
          quoteId: 'quote-123',
        })
        .expect(404);
    });

    it('should validate request payload', async () => {
      // Create a user and token
      const tenantUser = userRepository.create({
        name: 'Test Tenant',
        email: 'tenant@example.com',
        password: 'hashedPassword',
        role: UserRole.TENANT,
        propertyId: 'property-123',
      });

      await userRepository.save(tenantUser);

      const token = jwtService.sign({
        userId: tenantUser.id,
        email: tenantUser.email,
        role: tenantUser.role,
      });

      // Create a ticket
      const ticket = ticketRepository.create({
        title: 'Test Ticket',
        description: 'Test description',
        creatorId: tenantUser.id,
        supervisorId: 'supervisor-123',
        status: TicketStatus.PENDING_QUOTE_APPROVAL,
        propertyId: 'property-123',
        category: 'PLUMBING',
        priority: 'MEDIUM',
      });

      await ticketRepository.save(ticket);

      // Act & Assert: Should validate quoteId is required
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          // Missing quoteId
        })
        .expect(400);

      // Act & Assert: Should validate quoteId format
      await request(app.getHttpServer())
        .put(`/tickets/${ticket.id}/quote/approve`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          quoteId: 'invalid-uuid-format',
        })
        .expect(400);
    });
  });
});

// Helper function to get repository token
function getRepositoryToken<T>(entity: new (...args: any[]) => T) {
  return `${entity.name}Repository`;
}