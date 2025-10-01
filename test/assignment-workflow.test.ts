import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssignmentService } from '../services/assignment.service';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { TicketStatus } from '../entities/ticket.entity';

describe('AssignmentService - Technician Assignment Workflow', () => {
  let service: AssignmentService;
  let assignmentRepository: Repository<TicketAssignment>;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;

  const mockTechnician = {
    id: 'technician-1',
    email: 'technician@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'TECHNICIAN',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSupervisor = {
    id: 'supervisor-1',
    email: 'supervisor@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'SUPERVISOR',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTicket = {
    id: 'ticket-1',
    title: 'Broken AC',
    description: 'Air conditioning not working',
    status: TicketStatus.ASSIGNED,
    priority: 'HIGH',
    creatorId: 'user-1',
    supervisorId: 'supervisor-1',
    assigneeId: 'technician-1',
    propertyId: 'property-1',
    propertyName: 'Building A',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAssignment = {
    id: 'assignment-1',
    ticketId: 'ticket-1',
    technicianId: 'technician-1',
    supervisorId: 'supervisor-1',
    status: AssignmentStatus.PENDING,
    notes: 'Test assignment',
    createdAt: new Date(),
    updatedAt: new Date(),
    ticket: mockTicket,
    technician: mockTechnician,
    supervisor: mockSupervisor,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentService,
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

    service = module.get<AssignmentService>(AssignmentService);
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  describe('getTechnicianAssignments', () => {
    it('should return technician assignments with pagination', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockAssignment]),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const result = await service.getTechnicianAssignments('technician-1', AssignmentStatus.PENDING, 1, 10);

      expect(result).toEqual({
        assignments: [mockAssignment],
        total: 1,
      });

      expect(assignmentRepository.createQueryBuilder).toHaveBeenCalledWith('assignment');
    });

    it('should return all assignments when no status specified', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(2),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockAssignment, { ...mockAssignment, id: 'assignment-2' }]),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const result = await service.getTechnicianAssignments('technician-1');

      expect(result.assignments).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('acceptAssignment', () => {
    it('should accept assignment successfully', async () => {
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.ACCEPTED,
      });
      (ticketRepository.save as jest.fn).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
      });

      const result = await service.acceptAssignment('assignment-1', 'technician-1');

      expect(result.status).toBe(AssignmentStatus.ACCEPTED);
      expect(assignmentRepository.save).toHaveBeenCalledWith({
        ...mockAssignment,
        status: AssignmentStatus.ACCEPTED,
      });
      expect(ticketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
      });
    });

    it('should throw error if assignment not found', async () => {
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.acceptAssignment('invalid-assignment', 'technician-1'))
        .rejects.toThrow('Assignment not found or access denied');
    });

    it('should throw error if assignment not pending', async () => {
      const nonPendingAssignment = { ...mockAssignment, status: AssignmentStatus.ACCEPTED };
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(nonPendingAssignment);

      await expect(service.acceptAssignment('assignment-1', 'technician-1'))
        .rejects.toThrow('Cannot accept assignment with status ACCEPTED');
    });

    it('should throw error if technician does not own assignment', async () => {
      const otherTechnicianAssignment = { ...mockAssignment, technicianId: 'technician-2' };
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(otherTechnicianAssignment);

      await expect(service.acceptAssignment('assignment-1', 'technician-1'))
        .rejects.toThrow('Assignment not found or access denied');
    });
  });

  describe('declineAssignment', () => {
    it('should decline assignment successfully', async () => {
      const reason = 'Too busy with other assignments';
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.DECLINED,
        notes: `Test assignment\n\nDecline reason: ${reason}`,
      });
      (ticketRepository.save as jest.fn).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });

      const result = await service.declineAssignment('assignment-1', 'technician-1', reason);

      expect(result.status).toBe(AssignmentStatus.DECLINED);
      expect(result.notes).toContain('Decline reason: Too busy with other assignments');
      expect(ticketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });
    });

    it('should decline assignment without reason', async () => {
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...mockAssignment,
        status: AssignmentStatus.DECLINED,
      });
      (ticketRepository.save as jest.fn).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });

      const result = await service.declineAssignment('assignment-1', 'technician-1');

      expect(result.status).toBe(AssignmentStatus.DECLINED);
      expect(ticketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });
    });
  });

  describe('getAssignmentHistory', () => {
    it('should return assignment history with statistics', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(3),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          mockAssignment,
          { ...mockAssignment, id: 'assignment-2' },
          { ...mockAssignment, id: 'assignment-3' },
        ]),
      };

      (assignmentRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);
      (assignmentRepository.find as jest.Mock).mockResolvedValue([
        mockAssignment,
        { ...mockAssignment, id: 'assignment-2' },
        { ...mockAssignment, id: 'assignment-3' },
      ]);

      const result = await service.getAssignmentHistory('technician-1', 1, 10);

      expect(result.assignments).toHaveLength(3);
      expect(result.total).toBe(3);
      expect(result.stats).toEqual({
        total: 3,
        completed: 0,
        declined: 0,
        avgCompletionTime: 0,
      });
    });
  });

  describe('reassignTicket', () => {
    const newTechnician = { ...mockTechnician, id: 'technician-2' };

    it('should reassign ticket successfully', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (userRepository.findOne as jest.Mock).mockResolvedValue(newTechnician);
      (assignmentRepository.count as jest.Mock).mockResolvedValue(2); // Active assignments
      (assignmentRepository.update as jest.Mock).mockResolvedValue({ affected: 1 });
      (assignmentRepository.create as jest.Mock).mockReturnValue({
        ticketId: 'ticket-1',
        technicianId: 'technician-2',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.PENDING,
        notes: 'Test reassignment',
      });
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        id: 'new-assignment-1',
        ticketId: 'ticket-1',
        technicianId: 'technician-2',
        supervisorId: 'supervisor-1',
        status: AssignmentStatus.PENDING,
        notes: 'Test reassignment',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      (ticketRepository.save as jest.fn).mockResolvedValue({
        ...mockTicket,
        assigneeId: 'technician-2',
        status: TicketStatus.ASSIGNED,
      });

      const result = await service.reassignTicket(
        'ticket-1',
        'technician-2',
        'supervisor-1',
        'Test reassignment'
      );

      expect(result.technicianId).toBe('technician-2');
      expect(result.status).toBe(AssignmentStatus.PENDING);
      expect(ticketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        assigneeId: 'technician-2',
        status: TicketStatus.ASSIGNED,
      });
    });

    it('should throw error if ticket not found', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.reassignTicket('invalid-ticket', 'technician-2', 'supervisor-1'))
        .rejects.toThrow('Ticket not found or access denied');
    });

    it('should throw error if new technician not found', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (userRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.reassignTicket('ticket-1', 'invalid-technician', 'supervisor-1'))
        .rejects.toThrow('New technician not found');
    });

    it('should throw error if technician at maximum capacity', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (userRepository.findOne as jest.Mock).mockResolvedValue(newTechnician);
      (assignmentRepository.count as jest.Mock).mockResolvedValue(5); // Maximum capacity

      await expect(service.reassignTicket('ticket-1', 'technician-2', 'supervisor-1'))
        .rejects.toThrow('Technician has reached maximum assignment capacity');
    });
  });

  describe('cancelAssignment', () => {
    it('should cancel assignment successfully', async () => {
      const assignmentWithTicket = {
        ...mockAssignment,
        ticket: mockTicket,
      };

      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(assignmentWithTicket);
      (assignmentRepository.save as jest.Mock).mockResolvedValue({
        ...assignmentWithTicket,
        status: AssignmentStatus.DECLINED,
        notes: 'Test assignment\n\nCancelled by supervisor: Test cancellation',
      });
      (ticketRepository.save as jest.fn).mockResolvedValue({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });

      await service.cancelAssignment('assignment-1', 'supervisor-1', 'Test cancellation');

      expect(assignmentRepository.save).toHaveBeenCalledWith({
        ...assignmentWithTicket,
        status: AssignmentStatus.DECLINED,
        notes: 'Test assignment\n\nCancelled by supervisor: Test cancellation',
      });
      expect(ticketRepository.save).toHaveBeenCalledWith({
        ...mockTicket,
        status: TicketStatus.NEW,
        assigneeId: null,
      });
    });

    it('should throw error if assignment not found', async () => {
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.cancelAssignment('invalid-assignment', 'supervisor-1'))
        .rejects.toThrow('Assignment not found or access denied');
    });

    it('should throw error if assignment not pending', async () => {
      const acceptedAssignment = { ...mockAssignment, status: AssignmentStatus.ACCEPTED, ticket: mockTicket };
      (assignmentRepository.findOne as jest.Mock).mockResolvedValue(acceptedAssignment);

      await expect(service.cancelAssignment('assignment-1', 'supervisor-1'))
        .rejects.toThrow('Can only cancel pending assignments');
    });
  });
});