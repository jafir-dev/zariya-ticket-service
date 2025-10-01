import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketService } from '../services/ticket.service';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { MediaFile } from '../entities/media-file.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';

describe('TicketService - Supervisor Dashboard', () => {
  let service: TicketService;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let assignmentRepository: Repository<TicketAssignment>;

  const mockSupervisor = {
    id: 'supervisor-1',
    email: 'supervisor@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'SUPERVISOR',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTechnician = {
    id: 'technician-1',
    email: 'technician@example.com',
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'TECHNICIAN',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTicket = {
    id: 'ticket-1',
    title: 'Broken AC',
    description: 'Air conditioning not working',
    status: TicketStatus.NEW,
    priority: TicketPriority.HIGH,
    creatorId: 'user-1',
    supervisorId: 'supervisor-1',
    propertyId: 'property-1',
    propertyName: 'Building A',
    createdAt: new Date(),
    updatedAt: new Date(),
    creator: { firstName: 'User', lastName: 'One' },
    supervisor: mockSupervisor,
    mediaFiles: [],
    assignments: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketService,
        {
          provide: getRepositoryToken(Ticket),
          useValue: {
            createQueryBuilder: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(MediaFile),
          useValue: {},
        },
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TicketService>(TicketService);
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
  });

  describe('getSupervisorTickets', () => {
    it('should return supervisor tickets with pagination', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockTicket]),
      };

      (userRepository.findOne as jest.Mock).mockResolvedValue(mockSupervisor);
      (ticketRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const result = await service.getSupervisorTickets('supervisor-1', 1, 10);

      expect(result).toEqual({
        tickets: expect.any(Array),
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'supervisor-1' },
      });
    });

    it('should throw error if supervisor not found', async () => {
      (userRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.getSupervisorTickets('invalid-supervisor'))
        .rejects.toThrow('Supervisor not found');
    });
  });

  describe('getAvailableTechnicians', () => {
    it('should return available technicians', async () => {
      const mockTechnicians = [
        {
          id: 'technician-1',
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'technician@example.com',
          activeAssignments: '2',
        },
      ];

      const mockQueryBuilder = {
        leftJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockTechnicians),
      };

      (userRepository.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

      const result = await service.getAvailableTechnicians('property-1');

      expect(result).toEqual({
        technicians: [
          {
            id: 'technician-1',
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'technician@example.com',
            activeAssignments: 2,
            availability: 'BUSY',
          },
        ],
        total: 1,
      });
    });
  });

  describe('assignTechnician', () => {
    it('should assign technician to ticket successfully', async () => {
      const mockAssignment = {
        id: 'assignment-1',
        ticketId: 'ticket-1',
        technicianId: 'technician-1',
        supervisorId: 'supervisor-1',
        status: 'PENDING',
        notes: 'Test assignment',
      };

      const assignTechnicianRequest = {
        technicianId: 'technician-1',
        notes: 'Test assignment',
      };

      (ticketRepository.findOne as jest.Mock)
        .mockResolvedValueOnce(mockTicket) // First call for validation
        .mockResolvedValueOnce({ ...mockTicket, assigneeId: 'technician-1' }); // Second call after update

      (userRepository.findOne as jest.Mock).mockResolvedValue(mockTechnician);
      (assignmentRepository.create as jest.Mock).mockReturnValue(mockAssignment);
      (assignmentRepository.save as jest.Mock).mockResolvedValue(mockAssignment);
      (ticketRepository.save as jest.Mock).mockResolvedValue({
        ...mockTicket,
        assigneeId: 'technician-1',
        status: TicketStatus.ASSIGNED,
      });

      const result = await service.assignTechnician('ticket-1', assignTechnicianRequest, 'supervisor-1');

      expect(result).toEqual({
        success: true,
        ticketId: 'ticket-1',
        technicianId: 'technician-1',
        technicianName: 'Jane Smith',
        assignedAt: expect.any(Date),
        status: TicketStatus.ASSIGNED,
        notes: 'Test assignment',
      });

      expect(assignmentRepository.create).toHaveBeenCalledWith({
        ticketId: 'ticket-1',
        technicianId: 'technician-1',
        supervisorId: 'supervisor-1',
        status: 'PENDING',
        notes: 'Test assignment',
      });
    });

    it('should throw error if ticket not found', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.assignTechnician('invalid-ticket', {
        technicianId: 'technician-1',
      }, 'supervisor-1')).rejects.toThrow('Ticket not found or access denied');
    });

    it('should throw error if technician not found', async () => {
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (userRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.assignTechnician('ticket-1', {
        technicianId: 'invalid-technician',
      }, 'supervisor-1')).rejects.toThrow('Technician not found');
    });
  });
});