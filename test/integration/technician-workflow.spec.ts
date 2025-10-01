import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { MediaFile } from '../../src/entities/media-file.entity';
import { TicketAssignment } from '../../src/entities/assignment.entity';
import { TicketModule } from '../../src/ticket.module';
import { JwtAuthGuard } from '../../src/guards/jwt-auth.guard';
import { ConfigModule } from '@nestjs/config';
import { TicketStatus, TicketPriority } from '../../src/entities/ticket.entity';

describe('Technician Workflow Integration Tests', () => {
  let app: INestApplication;
  let ticketId: string;
  let technicianToken: string;
  let supervisorToken: string;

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
        TicketModule,
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context) => {
          const req = context.switchToHttp().getRequest();
          // Mock user based on token
          if (req.headers.authorization?.includes('technician-token')) {
            req.user = { userId: 'technician-123', role: 'TECHNICIAN' };
          } else if (req.headers.authorization?.includes('supervisor-token')) {
            req.user = { userId: 'supervisor-123', role: 'SUPERVISOR' };
          }
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Setup test data
    await setupTestData();
  });

  afterAll(async () => {
    await app.close();
  });

  const setupTestData = async () => {
    // Create test users
    await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'technician-123',
        email: 'technician@example.com',
        firstName: 'Test',
        lastName: 'Technician',
        role: 'TECHNICIAN',
      });

    await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'supervisor-123',
        email: 'supervisor@example.com',
        firstName: 'Test',
        lastName: 'Supervisor',
        role: 'SUPERVISOR',
      });

    await request(app.getHttpServer())
      .post('/users')
      .send({
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'Test',
        lastName: 'Tenant',
        role: 'TENANT',
      });

    // Create a test ticket
    const ticketResponse = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', 'Bearer tenant-token')
      .send({
        title: 'Test Ticket for Technician',
        description: 'This is a test ticket assigned to a technician',
        priority: TicketPriority.HIGH,
        propertyId: 'property-123',
        propertyName: 'Test Property',
        supervisorId: 'supervisor-123',
      });

    ticketId = ticketResponse.body.data.id;
  };

  describe('Technician Ticket Management Workflow', () => {
    it('should allow technician to view assigned tickets', async () => {
      // First assign the ticket to the technician
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/assign-technician`)
        .set('Authorization', 'Bearer supervisor-token')
        .send({
          technicianId: 'technician-123',
          notes: 'Assign to test technician',
        });

      // Technician views their tickets
      const response = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', 'Bearer technician-token')
        .query({ status: 'ASSIGNED' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.tickets).toHaveLength(1);
      expect(response.body.data.tickets[0].id).toBe(ticketId);
    });

    it('should allow technician to update ticket status to IN_PROGRESS', async () => {
      const response = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', 'Bearer technician-token')
        .send({
          status: TicketStatus.IN_PROGRESS,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.newStatus).toBe(TicketStatus.IN_PROGRESS);
      expect(response.body.data.ticketId).toBe(ticketId);
    });

    it('should allow technician to complete ticket with notes', async () => {
      const response = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', 'Bearer technician-token')
        .send({
          status: TicketStatus.COMPLETED,
          completionNotes: 'Ticket completed successfully. All issues resolved.',
          finalMediaFiles: ['http://example.com/before.jpg', 'http://example.com/after.jpg'],
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.newStatus).toBe(TicketStatus.COMPLETED);
      expect(response.body.data.notificationsSent).toHaveLength(2); // Tenant and Supervisor
    });

    it('should prevent technician from updating other technicians tickets', async () => {
      // Create another ticket assigned to different technician
      const otherTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', 'Bearer tenant-token')
        .send({
          title: 'Other Ticket',
          description: 'This ticket belongs to another technician',
          priority: TicketPriority.MEDIUM,
          propertyId: 'property-123',
          propertyName: 'Test Property',
          supervisorId: 'supervisor-123',
        });

      const otherTicketId = otherTicketResponse.body.data.id;

      // Assign to different technician
      await request(app.getHttpServer())
        .put(`/tickets/${otherTicketId}/assign-technician`)
        .set('Authorization', 'Bearer supervisor-token')
        .send({
          technicianId: 'other-technician-123',
        });

      // Try to update as original technician - should fail
      const response = await request(app.getHttpServer())
        .put(`/tickets/${otherTicketId}/status`)
        .set('Authorization', 'Bearer technician-token')
        .send({
          status: TicketStatus.IN_PROGRESS,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should validate status transitions', async () => {
      // Try to transition from COMPLETED to IN_PROGRESS - should fail
      const response = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/status`)
        .set('Authorization', 'Bearer technician-token')
        .send({
          status: TicketStatus.IN_PROGRESS,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Cannot transition');
    });
  });

  describe('Filtering and Pagination', () => {
    beforeAll(async () => {
      // Create additional test tickets
      for (let i = 0; i < 5; i++) {
        const ticketResponse = await request(app.getHttpServer())
          .post('/tickets')
          .set('Authorization', 'Bearer tenant-token')
          .send({
            title: `Additional Ticket ${i}`,
            description: `Test ticket ${i}`,
            priority: i % 2 === 0 ? TicketPriority.HIGH : TicketPriority.LOW,
            propertyId: 'property-123',
            propertyName: 'Test Property',
            supervisorId: 'supervisor-123',
          });

        const newTicketId = ticketResponse.body.data.id;

        await request(app.getHttpServer())
          .put(`/tickets/${newTicketId}/assign-technician`)
          .set('Authorization', 'Bearer supervisor-token')
          .send({
            technicianId: 'technician-123',
          });
      }
    });

    it('should filter tickets by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', 'Bearer technician-token')
        .query({ status: 'ASSIGNED' });

      expect(response.status).toBe(200);
      expect(response.body.data.tickets.length).toBeGreaterThan(0);
      response.body.data.tickets.forEach((ticket: any) => {
        expect(ticket.status).toBe('ASSIGNED');
      });
    });

    it('should filter tickets by priority', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', 'Bearer technician-token')
        .query({ priority: 'HIGH' });

      expect(response.status).toBe(200);
      expect(response.body.data.tickets.length).toBeGreaterThan(0);
      response.body.data.tickets.forEach((ticket: any) => {
        expect(ticket.priority).toBe('HIGH');
      });
    });

    it('should handle pagination correctly', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/technician')
        .set('Authorization', 'Bearer technician-token')
        .query({ page: 1, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body.data.tickets.length).toBeLessThanOrEqual(2);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(2);
      expect(response.body.data.pagination.total).toBeGreaterThan(0);
    });
  });
});