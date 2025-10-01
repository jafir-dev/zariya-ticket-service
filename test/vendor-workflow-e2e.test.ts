import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { Ticket } from '../src/entities/ticket.entity';
import { User, UserRole } from '../src/entities/user.entity';
import { AssignmentStatus } from '../src/entities/assignment.entity';
import { TicketStatus } from '../src/entities/ticket.entity';
import { AppModule } from '../src/app.module';

describe('Vendor Workflow E2E Tests', () => {
  let app: INestApplication;
  let assignmentRepository: Repository<TicketAssignment>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).overrideProvider(getRepositoryToken(TicketAssignment))
      .useValue({
        find: jest.fn(),
        findOne: jest.fn(),
        save: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        createQueryBuilder: jest.fn(),
      })
      .overrideProvider(getRepositoryToken(Ticket))
      .useValue({
        findOne: jest.fn(),
        save: jest.fn(),
        find: jest.fn(),
      })
      .overrideProvider(getRepositoryToken(User))
      .useValue({
        findOne: jest.fn(),
        save: jest.fn(),
        find: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    assignmentRepository = moduleFixture.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    ticketRepository = moduleFixture.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Vendor Assignment API Endpoints', () => {
    it('should handle vendor assignment endpoint requests', async () => {
      // Mock the assignment creation
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        vendorId: 'vendor-1',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.VENDOR_ASSIGNED,
        assignmentType: 'VENDOR',
        notes: 'Test assignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (assignmentRepository.save as jest.Mock).mockResolvedValue(mockAssignment);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue({
        id: 'ticket-1',
        status: TicketStatus.NEW,
      });
      (userRepository.findOne as jest.Mock).mockResolvedValue({
        id: 'vendor-1',
        role: UserRole.VENDOR,
      });

      const response = await request(app.getHttpServer())
        .post('/api/assignments/assign-vendor')
        .send({
          ticketId: 'ticket-1',
          vendorId: 'vendor-1',
          supervisorId: 'supervisor-1',
          notes: 'Test assignment'
        })
        .expect(201);

      expect(response.body.status).toBe(AssignmentStatus.VENDOR_ASSIGNED);
      expect(response.body.assignmentType).toBe('VENDOR');
    });

    it('should handle vendor assignment acceptance', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        vendorId: 'vendor-1',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.VENDOR_ASSIGNED,
        assignmentType: 'VENDOR',
        notes: 'Test assignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
      });

      const response = await request(app.getHttpServer())
        .post('/api/assignments/vendor/assignment-1/accept')
        .expect(200);

      expect(response.body.status).toBe(AssignmentStatus.VENDOR_IN_PROGRESS);
    });

    it('should handle vendor assignment completion', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        vendorId: 'vendor-1',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
        assignmentType: 'VENDOR',
        notes: 'Test assignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_COMPLETED,
        completionNotes: 'Work completed successfully',
      });

      const response = await request(app.getHttpServer())
        .post('/api/assignments/vendor/assignment-1/complete')
        .send({
          completionNotes: 'Work completed successfully'
        })
        .expect(200);

      expect(response.body.status).toBe(AssignmentStatus.VENDOR_COMPLETED);
    });

    it('should handle vendor assignment queries', async () => {
      const mockAssignments = [
        {
          id: 'assignment-1',
          ticketId: 'ticket-1',
          vendorId: 'vendor-1',
          supervisorId: 'supervisor-1',
          status: AssignmentStatus.VENDOR_ASSIGNED,
          assignmentType: 'VENDOR',
          notes: 'Test assignment',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (assignmentRepository.find as jest.Mock).mockResolvedValue(mockAssignments);

      const response = await request(app.getHttpServer())
        .get('/api/assignments/vendor')
        .query({ vendorId: 'vendor-1', status: AssignmentStatus.VENDOR_ASSIGNED })
        .expect(200);

      expect(response.body.assignments).toBeDefined();
      expect(Array.isArray(response.body.assignments)).toBe(true);
    });

    it('should handle vendor search endpoints', async () => {
      const mockVendors = [
        {
          id: 'vendor-1',
          companyName: 'Test Vendor',
          specializations: ['PLUMBING'],
          serviceAreas: ['Downtown'],
          approvalStatus: 'APPROVED',
          isAvailable: true,
        },
      ];

      // Mock the vendor service response
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        getMany: jest.fn().mockResolvedValue(mockVendors),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const response = await request(app.getHttpServer())
        .get('/api/vendors/available')
        .query({ specialization: 'PLUMBING', serviceArea: 'Downtown' })
        .expect(200);

      expect(response.body.vendors).toBeDefined();
      expect(Array.isArray(response.body.vendors)).toBe(true);
    });

    it('should handle vendor capacity validation', async () => {
      // Mock vendor at capacity
      (assignmentRepository.count as jest.Mock).mockResolvedValue(5); // At max capacity

      const response = await request(app.getHttpServer())
        .post('/api/assignments/assign-vendor')
        .send({
          ticketId: 'ticket-1',
          vendorId: 'vendor-1',
          supervisorId: 'supervisor-1',
          notes: 'Test assignment'
        })
        .expect(400); // Should fail due to capacity constraints

      expect(response.body.message).toContain('capacity');
    });
  });

  describe('Error Handling and Security', () => {
    it('should handle invalid assignment IDs', async () => {
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(null);

      await request(app.getHttpServer())
        .post('/api/assignments/vendor/invalid-id/accept')
        .expect(404);
    });

    it('should handle unauthorized access attempts', async () => {
      await request(app.getHttpServer())
        .get('/api/assignments/vendor')
        .expect(401); // No authentication token
    });

    it('should validate required fields', async () => {
      const incompleteData = {
        ticketId: 'ticket-1',
        // Missing vendorId and supervisorId
      };

      await request(app.getHttpServer())
        .post('/api/assignments/assign-vendor')
        .send(incompleteData)
        .expect(400); // Bad request due to missing fields
    });

    it('should handle database errors gracefully', async () => {
      (assignmentRepository.save as jest.Mock).mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app.getHttpServer())
        .post('/api/assignments/assign-vendor')
        .send({
          ticketId: 'ticket-1',
          vendorId: 'vendor-1',
          supervisorId: 'supervisor-1',
          notes: 'Test assignment'
        })
        .expect(500); // Internal server error

      expect(response.body.message).toBeDefined();
    });
  });

  describe('Performance and Rate Limiting', () => {
    it('should handle pagination in vendor search', async () => {
      const mockVendors = Array.from({ length: 20 }, (_, i) => ({
        id: `vendor-${i}`,
        companyName: `Vendor ${i}`,
        approvalStatus: 'APPROVED',
      }));

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(20),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockVendors.slice(0, 10)),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const response = await request(app.getHttpServer())
        .get('/api/vendors/search')
        .query({ limit: 10, offset: 0 })
        .expect(200);

      expect(response.body.vendors).toHaveLength(10);
      expect(response.body.total).toBe(20);
    });

    it('should handle concurrent vendor assignment requests', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        vendorId: 'vendor-1',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.VENDOR_ASSIGNED,
        assignmentType: 'VENDOR',
        notes: 'Test assignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (assignmentRepository.save as jest.Mock).mockResolvedValue(mockAssignment);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue({
        id: 'ticket-1',
        status: TicketStatus.NEW,
      });
      (userRepository.findOne as jest.Mock).mockResolvedValue({
        id: 'vendor-1',
        role: UserRole.VENDOR,
      });

      // Simulate concurrent requests
      const requests = Array(3).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/api/assignments/assign-vendor')
          .send({
            ticketId: 'ticket-1',
            vendorId: 'vendor-1',
            supervisorId: 'supervisor-1',
            notes: 'Concurrent test assignment'
          })
      );

      const responses = await Promise.all(requests);

      // All requests should be handled gracefully
      responses.forEach(response => {
        expect([201, 400, 409]).toContain(response.status);
      });
    });
  });

  describe('Integration with Other Services', () => {
    it('should integrate with user service for vendor validation', async () => {
      const mockVendor = {
        id: 'vendor-1',
        email: 'vendor@example.com',
        role: UserRole.VENDOR,
        firstName: 'Test',
        lastName: 'Vendor',
      };

      (userRepository.findOne as jest.Mock).mockResolvedValue(mockVendor);

      const response = await request(app.getHttpServer())
        .get('/api/vendors/vendor-1')
        .expect(200);

      expect(response.body.role).toBe(UserRole.VENDOR);
    });

    it('should integrate with notification service for vendor updates', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        vendorId: 'vendor-1',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.VENDOR_ASSIGNED,
        assignmentType: 'VENDOR',
        notes: 'Test assignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
      });

      const response = await request(app.getHttpServer())
        .post('/api/assignments/vendor/assignment-1/accept')
        .expect(200);

      // Should trigger notification integration
      expect(response.body.status).toBe(AssignmentStatus.VENDOR_IN_PROGRESS);
    });
  });
});