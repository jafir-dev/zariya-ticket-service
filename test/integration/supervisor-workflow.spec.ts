import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { TicketAssignment } from '../../src/entities/assignment.entity';
import { TicketStatus, TicketPriority } from '../../src/entities/ticket.entity';
import { UserRole } from '../../src/entities/user.entity';
import { AssignmentStatus } from '../../src/entities/assignment.entity';

describe('Supervisor Workflow Integration Tests', () => {
  let app: INestApplication;
  let supervisorId: string;
  let technicianId: string;
  let ticketId: string;
  let assignmentId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forFeature([Ticket, User, TicketAssignment]),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Create test users
    supervisorId = await createTestUser('supervisor', UserRole.SUPERVISOR);
    technicianId = await createTestUser('technician', UserRole.TECHNICIAN);
  });

  afterAll(async () => {
    await app.close();
  });

  async function createTestUser(username: string, role: UserRole): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/users')
      .send({
        username,
        email: `${username}@test.com`,
        firstName: 'Test',
        lastName: 'User',
        role,
        isActive: true,
      });

    return response.body.id;
  }

  describe('Complete Assignment Workflow', () => {
    it('should create ticket and assign to technician', async () => {
      // Step 1: Create a ticket
      const ticketData = {
        title: 'Leaking Pipe in Room 101',
        description: 'Water leak from ceiling pipe',
        propertyId: 'property-123',
        category: 'PLUMBING',
        priority: TicketPriority.HIGH,
        location: 'Room 101, Building A',
        reportedBy: 'tenant-123',
        mediaFiles: [],
      };

      const ticketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .send(ticketData)
        .expect(201);

      ticketId = ticketResponse.body.id;
      expect(ticketResponse.body.status).toBe(TicketStatus.OPEN);

      // Step 2: Get available technicians
      const techniciansResponse = await request(app.getHttpServer())
        .get('/tickets/technicians/available')
        .expect(200);

      expect(techniciansResponse.body.technicians).toEqual(expect.any(Array));
      expect(techniciansResponse.body.technicians.length).toBeGreaterThan(0);

      // Step 3: Assign ticket to technician
      const assignmentResponse = await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/assign-technician`)
        .send({
          technicianId,
          supervisorId,
          notes: 'Please fix this urgently',
          estimatedDuration: 120,
        })
        .expect(200);

      assignmentId = assignmentResponse.body.id;
      expect(assignmentResponse.body.status).toBe(AssignmentStatus.PENDING);
      expect(assignmentResponse.body.technicianId).toBe(technicianId);
      expect(assignmentResponse.body.supervisorId).toBe(supervisorId);
    });

    it('should get supervisor dashboard with new assignment', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .expect(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          tickets: expect.any(Array),
          total: expect.any(Number),
          page: expect.any(Number),
          limit: expect.any(Number),
          totalPages: expect.any(Number),
        })
      );

      // Find our ticket in the list
      const ourTicket = response.body.tickets.find((t: any) => t.id === ticketId);
      expect(ourTicket).toBeDefined();
      expect(ourTicket.currentAssignment).toBeDefined();
      expect(ourTicket.currentAssignment.technicianId).toBe(technicianId);
    });

    it('should allow technician to accept assignment', async () => {
      const response = await request(app.getHttpServer())
        .put(`/assignments/${assignmentId}/accept`)
        .expect(200);

      expect(response.body.status).toBe(AssignmentStatus.ACCEPTED);
      expect(response.body.acceptedAt).toBeDefined();

      // Verify ticket status is updated
      const ticketResponse = await request(app.getHttpServer())
        .get(`/tickets/${ticketId}`)
        .expect(200);

      expect(ticketResponse.body.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('should handle assignment rejection', async () => {
      // Create another ticket and assignment for rejection test
      const secondTicketData = {
        title: 'Broken Window',
        description: 'Window shattered in hallway',
        propertyId: 'property-123',
        category: 'MAINTENANCE',
        priority: TicketPriority.MEDIUM,
        location: 'Hallway, Building A',
        reportedBy: 'tenant-456',
        mediaFiles: [],
      };

      const secondTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .send(secondTicketData)
        .expect(201);

      const secondTicketId = secondTicketResponse.body.id;

      const secondAssignmentResponse = await request(app.getHttpServer())
        .put(`/tickets/${secondTicketId}/assign-technician`)
        .send({
          technicianId,
          supervisorId,
          notes: 'Please fix window',
          estimatedDuration: 60,
        })
        .expect(200);

      const secondAssignmentId = secondAssignmentResponse.body.id;

      // Reject the assignment
      const rejectResponse = await request(app.getHttpServer())
        .put(`/assignments/${secondAssignmentId}/decline`)
        .send({
          reason: 'Not qualified for window repair',
        })
        .expect(200);

      expect(rejectResponse.body.status).toBe(AssignmentStatus.DECLINED);
      expect(rejectResponse.body.declineReason).toBe('Not qualified for window repair');
    });

    it('should handle ticket reassignment', async () => {
      // Create a third ticket
      const thirdTicketData = {
        title: 'Electrical Issue',
        description: 'Power outage in conference room',
        propertyId: 'property-123',
        category: 'ELECTRICAL',
        priority: TicketPriority.URGENT,
        location: 'Conference Room, Building A',
        reportedBy: 'tenant-789',
        mediaFiles: [],
      };

      const thirdTicketResponse = await request(app.getHttpServer())
        .post('/tickets')
        .send(thirdTicketData)
        .expect(201);

      const thirdTicketId = thirdTicketResponse.body.id;

      // Assign to first technician
      const firstAssignmentResponse = await request(app.getHttpServer())
        .put(`/tickets/${thirdTicketId}/assign-technician`)
        .send({
          technicianId,
          supervisorId,
          notes: 'Power issue needs immediate attention',
          estimatedDuration: 180,
        })
        .expect(200);

      const firstAssignmentId = firstAssignmentResponse.body.id;

      // Create a second technician
      const secondTechnicianId = await createTestUser('technician2', UserRole.TECHNICIAN);

      // Reassign to second technician
      const reassignmentResponse = await request(app.getHttpServer())
        .put(`/assignments/${firstAssignmentId}/reassign`)
        .send({
          newTechnicianId: secondTechnicianId,
          supervisorId,
          reason: 'First technician overloaded',
        })
        .expect(200);

      expect(reassignmentResponse.body.technicianId).toBe(secondTechnicianId);
      expect(reassignmentResponse.body.status).toBe(AssignmentStatus.PENDING);

      // Verify first assignment is cancelled
      const firstAssignmentUpdated = await request(app.getHttpServer())
        .get(`/assignments/${firstAssignmentId}`)
        .expect(200);

      expect(firstAssignmentUpdated.body.status).toBe(AssignmentStatus.CANCELLED);
    });

    it('should get assignment statistics', async () => {
      const response = await request(app.getHttpServer())
        .get('/assignments/stats')
        .query({ supervisorId })
        .expect(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          total: expect.any(Number),
          pending: expect.any(Number),
          accepted: expect.any(Number),
          declined: expect.any(Number),
          cancelled: expect.any(Number),
          completed: expect.any(Number),
          avgResponseTime: expect.any(Number),
          completionRate: expect.any(Number),
        })
      );

      expect(response.body.total).toBeGreaterThan(0);
    });

    it('should get assignments by ticket', async () => {
      const response = await request(app.getHttpServer())
        .get(`/tickets/${ticketId}/assignments`)
        .expect(200);

      expect(response.body).toEqual(expect.any(Array));
      expect(response.body.length).toBeGreaterThan(0);

      // Find our assignment
      const ourAssignment = response.body.find((a: any) => a.id === assignmentId);
      expect(ourAssignment).toBeDefined();
      expect(ourAssignment.technicianId).toBe(technicianId);
    });

    it('should filter tickets by status in supervisor dashboard', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ status: TicketStatus.IN_PROGRESS })
        .expect(200);

      expect(response.body.tickets.every(
        (t: any) => t.status === TicketStatus.IN_PROGRESS
      )).toBe(true);
    });

    it('should filter tickets by property in supervisor dashboard', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ propertyId: 'property-123' })
        .expect(200);

      expect(response.body.tickets.every(
        (t: any) => t.propertyId === 'property-123'
      )).toBe(true);
    });

    it('should handle pagination in supervisor dashboard', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ page: 1, limit: 5 })
        .expect(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          tickets: expect.any(Array),
          total: expect.any(Number),
          page: 1,
          limit: 5,
          totalPages: expect.any(Number),
        })
      );

      expect(response.body.tickets.length).toBeLessThanOrEqual(5);
    });

    it('should validate technician availability', async () => {
      // Try to assign to an inactive technician
      const inactiveTechnicianId = await createTestUser('inactive-tech', UserRole.TECHNICIAN);

      // Deactivate the technician
      await request(app.getHttpServer())
        .put(`/users/${inactiveTechnicianId}/deactivate`)
        .expect(200);

      // Try to assign to inactive technician
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/assign-technician`)
        .send({
          technicianId: inactiveTechnicianId,
          supervisorId,
          notes: 'This should fail',
          estimatedDuration: 60,
        })
        .expect(400);
    });

    it('should handle assignment cancellation', async () => {
      const response = await request(app.getHttpServer())
        .put(`/assignments/${assignmentId}/cancel`)
        .send({
          supervisorId,
          reason: 'Ticket no longer needed',
        })
        .expect(200);

      expect(response.body.status).toBe(AssignmentStatus.CANCELLED);
      expect(response.body.cancelledAt).toBeDefined();
      expect(response.body.cancellationReason).toBe('Ticket no longer needed');
    });
  });

  describe('Error Handling', () => {
    it('should handle non-existent ticket', async () => {
      await request(app.getHttpServer())
        .get('/tickets/non-existent-ticket')
        .expect(404);
    });

    it('should handle invalid assignment ID', async () => {
      await request(app.getHttpServer())
        .get('/assignments/non-existent-assignment')
        .expect(404);
    });

    it('should validate required assignment fields', async () => {
      await request(app.getHttpServer())
        .put(`/tickets/${ticketId}/assign-technician`)
        .send({
          // Missing required fields
        })
        .expect(400);
    });

    it('should handle unauthorized access', async () => {
      await request(app.getHttpServer())
        .put(`/assignments/${assignmentId}/accept`)
        .expect(401); // Or 403 depending on auth setup
    });
  });
});