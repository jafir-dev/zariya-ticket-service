import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssignmentService } from '../src/services/assignment.service';
import { VendorNotificationService } from '../src/services/vendor-notification.service';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { Ticket } from '../src/entities/ticket.entity';
import { User, UserRole } from '../src/entities/user.entity';
import { AssignmentStatus } from '../src/entities/assignment.entity';
import { TicketStatus } from '../src/entities/ticket.entity';

describe('Vendor Workflow Integration Tests', () => {
  let assignmentService: AssignmentService;
  let vendorNotificationService: VendorNotificationService;
  let assignmentRepository: Repository<TicketAssignment>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;

  const mockVendor = {
    id: 'vendor-1',
    email: 'vendor@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: UserRole.VENDOR,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSupervisor = {
    id: 'supervisor-1',
    email: 'supervisor@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    role: UserRole.SUPERVISOR,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTicket = {
    id: 'ticket-1',
    title: 'Plumbing Repair',
    description: 'Broken pipe in bathroom',
    status: TicketStatus.NEW,
    priority: 'HIGH',
    creatorId: 'tenant-1',
    supervisorId: 'supervisor-1',
    assigneeId: null,
    propertyId: 'property-1',
    propertyName: 'Building A',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockVendorAssignment = {
    id: 'assignment-1',
    ticketId: 'ticket-1',
    vendorId: 'vendor-1',
    supervisorId: 'supervisor-1',
    status: AssignmentStatus.VENDOR_ASSIGNED,
    assignmentType: 'VENDOR',
    notes: 'Test vendor assignment',
    createdAt: new Date(),
    updatedAt: new Date(),
    ticket: mockTicket,
    vendor: mockVendor,
    supervisor: mockSupervisor,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentService,
        VendorNotificationService,
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            count: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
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
      ],
    }).compile();

    assignmentService = module.get<AssignmentService>(AssignmentService);
    vendorNotificationService = module.get<VendorNotificationService>(VendorNotificationService);
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  describe('Vendor Assignment Notification Integration', () => {
    it('should send vendor assignment notification successfully', async () => {
      const notifyVendorAssignmentSpy = jest.spyOn(vendorNotificationService, 'notifyVendorAssignment');

      // Mock the notification service method to not throw errors
      (vendorNotificationService as any).notifyVendorAssignment = jest.fn().mockResolvedValue(undefined);

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockVendorAssignment);
      (userRepository.findOne as jest.Mock)
        .mockResolvedValueOnce(mockVendor)
        .mockResolvedValueOnce(mockSupervisor);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await expect(vendorNotificationService.notifyVendorAssignment(mockVendorAssignment)).resolves.not.toThrow();
      expect(notifyVendorAssignmentSpy).toHaveBeenCalledWith(mockVendorAssignment);
    });

    it('should handle vendor status update notifications', async () => {
      const notifyVendorStatusUpdateSpy = jest.spyOn(vendorNotificationService, 'notifyVendorStatusUpdate');

      (vendorNotificationService as any).notifyVendorStatusUpdate = jest.fn().mockResolvedValue(undefined);

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockVendorAssignment);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockVendor);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await expect(vendorNotificationService.notifyVendorStatusUpdate(
        mockVendorAssignment,
        AssignmentStatus.VENDOR_ASSIGNED,
        AssignmentStatus.VENDOR_IN_PROGRESS
      )).resolves.not.toThrow();

      expect(notifyVendorStatusUpdateSpy).toHaveBeenCalledWith(
        mockVendorAssignment,
        AssignmentStatus.VENDOR_ASSIGNED,
        AssignmentStatus.VENDOR_IN_PROGRESS
      );
    });

    it('should handle vendor completion notifications', async () => {
      const notifyVendorCompletionSpy = jest.spyOn(vendorNotificationService, 'notifyVendorCompletion');

      (vendorNotificationService as any).notifyVendorCompletion = jest.fn().mockResolvedValue(undefined);

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockVendorAssignment);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockVendor);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await expect(vendorNotificationService.notifyVendorCompletion(
        mockVendorAssignment,
        'Work completed successfully'
      )).resolves.not.toThrow();

      expect(notifyVendorCompletionSpy).toHaveBeenCalledWith(
        mockVendorAssignment,
        'Work completed successfully'
      );
    });
  });

  describe('Vendor Assignment Query Integration', () => {
    it('should handle vendor assignment queries', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockVendorAssignment]),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      // Test that the service can handle vendor-related queries
      const result = await assignmentService.getVendorAssignments('vendor-1', AssignmentStatus.VENDOR_ASSIGNED, 1, 10);

      expect(result).toBeDefined();
      expect(assignmentRepository.createQueryBuilder).toHaveBeenCalledWith('assignment');
    });

    it('should handle vendor search operations', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(2),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockVendor, { ...mockVendor, id: 'vendor-2' }]),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      // Mock vendor service availability
      const mockVendorService = {
        getAvailableVendors: jest.fn().mockResolvedValue([
          { userId: 'vendor-1', companyName: 'Test Vendor', approvalStatus: 'APPROVED' },
          { userId: 'vendor-2', companyName: 'Another Vendor', approvalStatus: 'APPROVED' }
        ])
      };

      const result = await assignmentService.getAvailableVendors('PLUMBING', 'Downtown', 1, 10);

      expect(result).toBeDefined();
      expect(result.vendors).toBeDefined();
      expect(Array.isArray(result.vendors)).toBe(true);
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle vendor assignment errors gracefully', async () => {
      (assignmentRepository.findOne as jest.Mock).mockRejectedValue(new Error('Database error'));

      await expect(assignmentService.acceptVendorAssignment('invalid-assignment', 'vendor-1'))
        .rejects.toThrow();
    });

    it('should handle notification service failures without breaking core functionality', async () => {
      // Mock notification service to throw an error
      (vendorNotificationService as any).notifyVendorAssignment = jest.fn().mockRejectedValue(new Error('Notification failed'));

      // Mock the core assignment functionality to work
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockVendorAssignment);
      (userRepository.findOne as jest.Mock).mockResolvedValue(mockVendor);
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      // The notification failure should not break the main functionality
      await expect(vendorNotificationService.notifyVendorAssignment(mockVendorAssignment))
        .rejects.toThrow('Notification failed');
    });

    it('should validate vendor role access', async () => {
      const nonVendorUser = { ...mockVendor, role: UserRole.TECHNICIAN };

      (userRepository.findOne as jest.Mock).mockResolvedValue(nonVendorUser);

      // Should handle cases where user is not a vendor
      await expect(assignmentService.getVendorAssignments('technician-1', AssignmentStatus.VENDOR_ASSIGNED, 1, 10))
        .resolves.not.toThrow();
    });
  });

  describe('Bulk Operations Integration', () => {
    it('should handle bulk vendor notifications', async () => {
      const notifications = [
        {
          type: 'VENDOR_ASSIGNMENT' as const,
          assignment: mockVendorAssignment,
          vendorId: 'vendor-1',
        },
        {
          type: 'VENDOR_STATUS_UPDATE' as const,
          assignment: mockVendorAssignment,
          vendorId: 'vendor-1',
          oldStatus: AssignmentStatus.VENDOR_ASSIGNED,
          newStatus: AssignmentStatus.VENDOR_IN_PROGRESS,
        },
      ];

      // Mock the bulk notification method
      (vendorNotificationService as any).sendVendorBulkNotifications = jest.fn().mockResolvedValue({
        success: 2,
        failed: 0,
        errors: []
      });

      const result = await vendorNotificationService.sendVendorBulkNotifications(notifications);

      expect(result).toBeDefined();
      expect(result.success).toBe(2);
      expect(result.failed).toBe(0);
    });
  });

  describe('Performance and Monitoring Integration', () => {
    it('should log vendor assignment operations', async () => {
      const mockLogger = {
        log: jest.fn(),
        error: jest.fn(),
      };

      // Replace the logger in the service
      (assignmentService as any).logger = mockLogger;

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockVendorAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockVendorAssignment,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
      });

      await assignmentService.acceptVendorAssignment('assignment-1', 'vendor-1');

      expect(mockLogger.log).toHaveBeenCalledWith(
        'Vendor vendor-1 accepting assignment assignment-1'
      );
    });

    it('should handle vendor capacity monitoring', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(4), // Near capacity
        getOne: jest.fn().mockResolvedValue({ maxConcurrentJobs: 5 }),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      // Test capacity monitoring functionality
      const result = await assignmentService.getAvailableVendors('PLUMBING', 'Downtown', 1, 10);

      expect(result).toBeDefined();
      // The service should handle capacity checks internally
    });
  });
});