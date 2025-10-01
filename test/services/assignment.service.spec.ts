import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssignmentService } from '../../src/services/assignment.service';
import { TicketAssignment } from '../../src/entities/assignment.entity';
import { AssignmentStatus } from '../../src/entities/assignment.entity';
import { VendorService } from '../../../zariya-user-service/src/services/vendor.service';
import { VendorNotificationService } from '../../src/services/vendor-notification.service';
import { BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';

describe('AssignmentService', () => {
  let service: AssignmentService;
  let assignmentRepository: Repository<TicketAssignment>;
  let ticketRepository: any;
  let userRepository: any;
  let vendorService: VendorService;
  let vendorNotificationService: VendorNotificationService;

  const mockAssignmentRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockTicketRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockVendorService = {
    incrementCurrentJobs: jest.fn(),
    decrementCurrentJobs: jest.fn(),
    getAvailableVendors: jest.fn(),
  };

  const mockVendorNotificationService = {
    notifyVendorAssignment: jest.fn(),
    notifyVendorStatusUpdate: jest.fn(),
    notifyVendorCompletion: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentService,
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: mockAssignmentRepository,
        },
        {
          provide: 'TicketRepository',
          useValue: mockTicketRepository,
        },
        {
          provide: 'UserRepository',
          useValue: mockUserRepository,
        },
        {
          provide: VendorService,
          useValue: mockVendorService,
        },
        {
          provide: VendorNotificationService,
          useValue: mockVendorNotificationService,
        },
      ],
    }).compile();

    service = module.get<AssignmentService>(AssignmentService);
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    ticketRepository = module.get('TicketRepository');
    userRepository = module.get('UserRepository');
    vendorService = module.get(VendorService);
    vendorNotificationService = module.get(VendorNotificationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('assignToVendor', () => {
    it('should assign ticket to vendor successfully', async () => {
      const ticketId = 'ticket-123';
      const vendorId = 'vendor-123';
      const supervisorId = 'sup-123';
      const expectedCompletionDate = new Date();
      const quotedPrice = 500;
      const notes = 'Please fix this urgently';

      const mockTicket = {
        id: ticketId,
        status: 'NEW',
        title: 'Leaking Pipe',
        propertyId: 'prop-123',
        supervisorId: supervisorId,
      };

      const mockVendor = {
        id: vendorId,
        role: 'VENDOR',
        vendorProfile: {
          approvalStatus: 'APPROVED',
          companyName: 'Test Vendor'
        },
      };

      const mockAssignment = {
        id: 'assignment-123',
        ticketId,
        vendorId,
        supervisorId,
        status: AssignmentStatus.VENDOR_ASSIGNED,
        expectedCompletionDate,
        quotedPrice,
        notes: notes || `Assigned to vendor: ${mockVendor.vendorProfile.companyName}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockVendor);
      mockVendorService.incrementCurrentJobs.mockResolvedValue(true);
      mockAssignmentRepository.create.mockReturnValue(mockAssignment);
      mockAssignmentRepository.save.mockResolvedValue(mockAssignment);
      mockTicketRepository.save.mockResolvedValue({ ...mockTicket, assigneeId: vendorId, status: 'ASSIGNED' });
      mockVendorNotificationService.notifyVendorAssignment.mockResolvedValue(undefined);

      const result = await service.assignToVendor(
        ticketId,
        vendorId,
        supervisorId,
        expectedCompletionDate,
        quotedPrice,
        notes
      );

      expect(result).toEqual(mockAssignment);
      expect(mockVendorService.incrementCurrentJobs).toHaveBeenCalledWith(vendorId);
      expect(mockVendorNotificationService.notifyVendorAssignment).toHaveBeenCalledWith(mockAssignment);
      expect(mockTicketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        assigneeId: vendorId,
        status: 'ASSIGNED'
      });
    });

    it('should throw error when ticket not found', async () => {
      const ticketId = 'ticket-123';
      const vendorId = 'vendor-123';
      const supervisorId = 'sup-123';

      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.assignToVendor(ticketId, vendorId, supervisorId))
        .rejects.toThrow(new BadRequestException('Ticket not found or access denied'));
    });

    it('should throw error when vendor not found', async () => {
      const ticketId = 'ticket-123';
      const vendorId = 'vendor-123';
      const supervisorId = 'sup-123';

      const mockTicket = {
        id: ticketId,
        status: 'NEW',
        supervisorId: supervisorId,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.assignToVendor(ticketId, vendorId, supervisorId))
        .rejects.toThrow(new BadRequestException('Vendor not found or not approved'));
    });

    it('should throw error when vendor is not approved', async () => {
      const ticketId = 'ticket-123';
      const vendorId = 'vendor-123';
      const supervisorId = 'sup-123';

      const mockTicket = {
        id: ticketId,
        status: 'NEW',
        supervisorId: supervisorId,
      };

      const mockVendor = {
        id: vendorId,
        role: 'VENDOR',
        vendorProfile: {
          approvalStatus: 'PENDING'
        },
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockVendor);

      await expect(service.assignToVendor(ticketId, vendorId, supervisorId))
        .rejects.toThrow(new BadRequestException('Vendor not found or not approved'));
    });

    it('should throw error when vendor has reached capacity', async () => {
      const ticketId = 'ticket-123';
      const vendorId = 'vendor-123';
      const supervisorId = 'sup-123';

      const mockTicket = {
        id: ticketId,
        status: 'NEW',
        supervisorId: supervisorId,
      };

      const mockVendor = {
        id: vendorId,
        role: 'VENDOR',
        vendorProfile: {
          approvalStatus: 'APPROVED'
        },
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockVendor);
      mockVendorService.incrementCurrentJobs.mockResolvedValue(false);

      await expect(service.assignToVendor(ticketId, vendorId, supervisorId))
        .rejects.toThrow(new ConflictException('Vendor has reached maximum assignment capacity'));
    });
  });

  describe('acceptVendorAssignment', () => {
    it('should accept vendor assignment successfully', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';

      const mockAssignment = {
        id: assignmentId,
        vendorId: vendorId,
        status: AssignmentStatus.VENDOR_ASSIGNED,
        ticket: {
          id: 'ticket-123',
          status: 'ASSIGNED'
        }
      };

      const updatedAssignment = {
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_IN_PROGRESS
      };

      mockAssignmentRepository.findOne.mockResolvedValue(mockAssignment);
      mockAssignmentRepository.save.mockResolvedValue(updatedAssignment);
      mockTicketRepository.save.mockResolvedValue({ ...mockAssignment.ticket, status: 'IN_PROGRESS' });
      mockVendorNotificationService.notifyVendorStatusUpdate.mockResolvedValue(undefined);

      const result = await service.acceptVendorAssignment(assignmentId, vendorId);

      expect(result).toEqual(updatedAssignment);
      expect(mockVendorNotificationService.notifyVendorStatusUpdate).toHaveBeenCalledWith(
        updatedAssignment,
        AssignmentStatus.VENDOR_ASSIGNED,
        AssignmentStatus.VENDOR_IN_PROGRESS
      );
    });

    it('should throw error when assignment not found', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';

      mockAssignmentRepository.findOne.mockResolvedValue(null);

      await expect(service.acceptVendorAssignment(assignmentId, vendorId))
        .rejects.toThrow(new NotFoundException('Assignment not found or access denied'));
    });

    it('should throw error when assignment status is incorrect', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';

      const mockAssignment = {
        id: assignmentId,
        vendorId: vendorId,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
      };

      mockAssignmentRepository.findOne.mockResolvedValue(mockAssignment);

      await expect(service.acceptVendorAssignment(assignmentId, vendorId))
        .rejects.toThrow(new BadRequestException('Cannot accept assignment with status VENDOR_IN_PROGRESS'));
    });
  });

  describe('completeVendorAssignment', () => {
    it('should complete vendor assignment successfully', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';
      const completionNotes = 'Fixed the issue successfully';

      const mockAssignment = {
        id: assignmentId,
        vendorId: vendorId,
        status: AssignmentStatus.VENDOR_IN_PROGRESS,
        ticket: {
          id: 'ticket-123',
          status: 'IN_PROGRESS'
        }
      };

      const updatedAssignment = {
        ...mockAssignment,
        status: AssignmentStatus.VENDOR_COMPLETED,
        notes: completionNotes
      };

      mockAssignmentRepository.findOne.mockResolvedValue(mockAssignment);
      mockAssignmentRepository.save.mockResolvedValue(updatedAssignment);
      mockTicketRepository.save.mockResolvedValue({ ...mockAssignment.ticket, status: 'COMPLETED' });
      mockVendorService.decrementCurrentJobs.mockResolvedValue(undefined);
      mockVendorNotificationService.notifyVendorCompletion.mockResolvedValue(undefined);

      const result = await service.completeVendorAssignment(assignmentId, vendorId, completionNotes);

      expect(result).toEqual(updatedAssignment);
      expect(mockVendorService.decrementCurrentJobs).toHaveBeenCalledWith(vendorId);
      expect(mockVendorNotificationService.notifyVendorCompletion).toHaveBeenCalledWith(updatedAssignment, completionNotes);
    });

    it('should throw error when assignment not found', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';

      mockAssignmentRepository.findOne.mockResolvedValue(null);

      await expect(service.completeVendorAssignment(assignmentId, vendorId))
        .rejects.toThrow(new NotFoundException('Assignment not found or access denied'));
    });

    it('should throw error when assignment status is incorrect', async () => {
      const assignmentId = 'assignment-123';
      const vendorId = 'vendor-123';

      const mockAssignment = {
        id: assignmentId,
        vendorId: vendorId,
        status: AssignmentStatus.VENDOR_ASSIGNED,
      };

      mockAssignmentRepository.findOne.mockResolvedValue(mockAssignment);

      await expect(service.completeVendorAssignment(assignmentId, vendorId))
        .rejects.toThrow(new BadRequestException('Cannot complete assignment with status VENDOR_ASSIGNED'));
    });
  });

  describe('getVendorAssignments', () => {
    it('should return vendor assignments with pagination', async () => {
      const vendorId = 'vendor-123';
      const page = 1;
      const limit = 10;

      const mockAssignments = [
        {
          id: 'assignment-1',
          vendorId: vendorId,
          status: AssignmentStatus.VENDOR_ASSIGNED,
          ticket: {
            id: 'ticket-1',
            title: 'Test Ticket 1'
          }
        }
      ];

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockAssignments)
      };

      mockAssignmentRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getVendorAssignments(vendorId, AssignmentStatus.VENDOR_ASSIGNED, page, limit);

      expect(result).toEqual({
        assignments: mockAssignments,
        total: 1
      });
      expect(mockAssignmentRepository.createQueryBuilder).toHaveBeenCalledWith('assignment');
    });
  });
});