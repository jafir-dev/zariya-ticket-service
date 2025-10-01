import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { MediaFile } from '../../src/entities/media-file.entity';
import { TicketAssignment } from '../../src/entities/assignment.entity';
import { TicketModule } from '../../src/ticket.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TicketStatus, TicketPriority } from '../../src/entities/ticket.entity';

describe('Technician E2E Workflow', () => {
  let app: INestApplication;
  let configService: ConfigService;
  let technicianToken: string;
  let supervisorToken: string;
  let tenantToken: string;
  let ticketId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot(),
        TypeOrmModule.forRoot({
          type: 'mysql',
          host: 'localhost',
          port: 3306,
          username: 'test',
          password: 'test',
          database: 'zariya_test',
          entities: [Ticket, User, MediaFile, TicketAssignment],
          synchronize: true,
        }),
        JwtModule.registerAsync({
          useFactory: (configService: ConfigService) => ({
            secret: configService.get<string>('JWT_SECRET', 'test-secret'),
            signOptions: { expiresIn: '1h' },
          }),
          inject: [ConfigService],
        }),
        TicketModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    configService = moduleFixture.get<ConfigService>(ConfigService);
    await app.init();

    // Setup test data and get auth tokens
    await setupTestData();
  });

  afterAll(async () => {
    await app.close();
  });

  const setupTestData = async () => {
    // Create test users
    const technicianResponse = await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'technician-e2e-123',
        email: 'technician-e2e@example.com',
        firstName: 'E2E',
        lastName: 'Technician',
        role: 'TECHNICIAN',
      });

    const supervisorResponse = await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'supervisor-e2e-123',
        email: 'supervisor-e2e@example.com',
        firstName: 'E2E',
        lastName: 'Supervisor',
        role: 'SUPERVISOR',
      });

    const tenantResponse = await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'tenant-e2e-123',
        email: 'tenant-e2e@example.com',
        firstName: 'E2E',
        lastName: 'Tenant',
        role: 'TENANT',
      });

    // Get JWT tokens (simplified for E2E test)
    technicianToken = 'technician-e2e-token';
    supervisorToken = 'supervisor-e2e-token';
    tenantToken = 'tenant-e2e-token';
  };

  describe('Complete Technician Workflow', () => {
    it('should handle the complete ticket lifecycle from creation to completion', async () => {
      // Step 1: Tenant creates a ticket
      const createTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          title: 'E2E Test - Kitchen Sink Leak',
          description: 'The kitchen sink is leaking and needs immediate repair. Water is dripping onto the floor.',
          priority: TicketPriority.HIGH,
          category: 'Plumbing',
          propertyId: 'property-e2e-123',
          propertyName: 'E2E Test Apartment',
          unitNumber: '5B',
          floor: '5th Floor',
          area: 'Kitchen',
          supervisorId: 'supervisor-e2e-123',
        })
        .expect(201);

      expect(createTicketResponse.body.success).toBe(true);
      ticketId = createTicketResponse.body.data.id;
      expect(createTicketResponse.body.data.status).toBe(TicketStatus.NEW);

      // Step 2: Supervisor assigns ticket to technician
      const assignResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/assign-technician`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send({
          technicianId: 'technician-e2e-123',
          notes: 'Please handle this urgently as it is a high priority plumbing issue',
        })
        .expect(200);

      expect(assignResponse.body.success).toBe(true);
      expect(assignResponse.body.data.status).toBe(TicketStatus.ASSIGNED);

      // Step 3: Technician views their assigned tickets
      const technicianTicketsResponse = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken}`)
        .query({ status: 'ASSIGNED' })
        .expect(200);

      expect(technicianTicketsResponse.body.success).toBe(true);
      expect(technicianTicketsResponse.body.data.tickets).toHaveLength(1);
      expect(technicianTicketsResponse.body.data.tickets[0].id).toBe(ticketId);

      // Step 4: Technician views ticket details
      const ticketDetailResponse = await request(app.getHttpServer())
        .get(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      expect(ticketDetailResponse.body.success).toBe(true);
      expect(ticketDetailResponse.body.data.id).toBe(ticketId);
      expect(ticketDetailResponse.body.data.title).toBe('E2E Test - Kitchen Sink Leak');

      // Step 5: Technician updates status to IN_PROGRESS
      const inProgressResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          status: TicketStatus.IN_PROGRESS,
        })
        .expect(200);

      expect(inProgressResponse.body.success).toBe(true);
      expect(inProgressResponse.body.data.newStatus).toBe(TicketStatus.IN_PROGRESS);

      // Step 6: Technician completes the ticket with completion notes
      const completeResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          status: TicketStatus.COMPLETED,
          completionNotes: 'Fixed the kitchen sink leak. Replaced the worn-out washer and tightened all connections. No more leaks detected.',
          finalMediaFiles: [
            'http://example.com/before-repair.jpg',
            'http://example.com/after-repair.jpg',
          ],
        })
        .expect(200);

      expect(completeResponse.body.success).toBe(true);
      expect(completeResponse.body.data.newStatus).toBe(TicketStatus.COMPLETED);
      expect(completeResponse.body.data.notificationsSent).toHaveLength(2);

      // Step 7: Verify ticket is marked as completed
      const verifyResponse = await request(app.getHttpServer())
        .get(`/tickets/${ticketId}`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      expect(verifyResponse.body.success).toBe(true);
      expect(verifyResponse.body.data.status).toBe(TicketStatus.COMPLETED);

      // Step 8: Technician tries to update completed ticket (should fail)
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          status: TicketStatus.IN_PROGRESS,
        })
        .expect(400);
    });

    it('should handle multiple technicians with different assignments', async () => {
      // Create second technician
      await request(app.getHttpServer())
        .post('/users')
        .send({
          id: 'technician-e2e-456',
          email: 'technician2-e2e@example.com',
          firstName: 'E2E',
          lastName: 'Technician2',
          role: 'TECHNICIAN',
        });

      // Create second ticket
      const secondTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          title: 'E2E Test - Electrical Issue',
          description: 'Light switch in living room not working',
          priority: TicketPriority.MEDIUM,
          propertyId: 'property-e2e-123',
          propertyName: 'E2E Test Apartment',
          unitNumber: '3A',
          floor: '3rd Floor',
          area: 'Living Room',
          supervisorId: 'supervisor-e2e-123',
        })
        .expect(201);

      const secondTicketId = secondTicketResponse.body.data.id;

      // Assign second ticket to second technician
      await request(app.getHttpServer())
        .put(`/tickets/${secondTicketId}/assign-technician`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send({
          technicianId: 'technician-e2e-456',
        });

      // First technician should only see their assigned ticket
      const firstTechnicianTickets = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      expect(firstTechnicianTickets.body.data.tickets).toHaveLength(1);
      expect(firstTechnicianTickets.body.data.tickets[0].id).toBe(ticketId);

      // Second technician should only see their assigned ticket
      const secondTechnicianTickets = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken.replace('123', '456')}`)
        .expect(200);

      expect(secondTechnicianTickets.body.data.tickets).toHaveLength(1);
      expect(secondTechnicianTickets.body.data.tickets[0].id).toBe(secondTicketId);
    });

    it('should handle filtering and pagination correctly', async () => {
      // Create multiple test tickets for the first technician
      for (let i = 0; i < 5; i++) {
        const ticketResponse = await request(app.getHttpServer())
          .post('/tickets')
          .set('Authorization', `Bearer ${tenantToken}`)
          .send({
            title: `E2E Test Ticket ${i}`,
            description: `Test ticket ${i} for filtering`,
            priority: i % 2 === 0 ? TicketPriority.HIGH : TicketPriority.LOW,
            propertyId: 'property-e2e-123',
            propertyName: 'E2E Test Apartment',
            supervisorId: 'supervisor-e2e-123',
          })
          .expect(201);

        const newTicketId = ticketResponse.body.data.id;

        await request(app.getHttpServer())
          .put(`/tickets/${newTicketId}/assign-technician`)
          .set('Authorization', `Bearer ${supervisorToken}`)
          .send({
            technicianId: 'technician-e2e-123',
          });
      }

      // Test filtering by status
      const assignedTickets = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken}`)
        .query({ status: 'ASSIGNED' })
        .expect(200);

      expect(assignedTickets.body.data.tickets.length).toBeGreaterThan(0);
      assignedTickets.body.data.tickets.forEach((ticket: any) => {
        expect(ticket.status).toBe('ASSIGNED');
      });

      // Test filtering by priority
      const highPriorityTickets = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken}`)
        .query({ priority: 'HIGH' })
        .expect(200);

      expect(highPriorityTickets.body.data.tickets.length).toBeGreaterThan(0);
      highPriorityTickets.body.data.tickets.forEach((ticket: any) => {
        expect(ticket.priority).toBe('HIGH');
      });

      // Test pagination
      const paginatedTickets = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', `Bearer ${technicianToken}`)
        .query({ page: 1, limit: 3 })
        .expect(200);

      expect(paginatedTickets.body.data.tickets.length).toBeLessThanOrEqual(3);
      expect(paginatedTickets.body.data.pagination.page).toBe(1);
      expect(paginatedTickets.body.data.pagination.limit).toBe(3);
    });

    it('should validate all business rules and constraints', async () => {
      // Test unauthorized access (no token)
      await request(app.getHttpServer())
        .get('/tickets/technician')
        .expect(401);

      // Test invalid status transition
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          status: TicketStatus.NEW, // Cannot transition from COMPLETED to NEW
        })
        .expect(400);

      // Test access to another technician's ticket
      const otherTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${tenantToken}`)
        .send({
          title: 'Other Technician Ticket',
          description: 'This should not be accessible',
          priority: TicketPriority.MEDIUM,
          propertyId: 'property-e2e-123',
          propertyName: 'E2E Test Apartment',
          supervisorId: 'supervisor-e2e-123',
        })
        .expect(201);

      const otherTicketId = otherTicketResponse.body.data.id;

      // Assign to second technician
      await request(app.getHttpServer())
        .put(`/tickets/${otherTicketId}/assign-technician`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .send({
          technicianId: 'technician-e2e-456',
        });

      // First technician tries to access second technician's ticket
      await request(app.getHttpServer())
        .put(`/tickets/${otherTicketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          status: TicketStatus.IN_PROGRESS,
        })
        .expect(400);
    });

    it('should handle error scenarios gracefully', async () => {
      // Test non-existent ticket
      await request(app.getHttpServer())
        .get('/tickets/non-existent-ticket')
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(404);

      // Test invalid ticket ID format
      await request(app.getHttpServer())
        .get('/tickets/invalid-id-format')
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(400);

      // Test malformed JSON in request body
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);
    });
  });
});