import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketService } from '../src/services/ticket.service';
import { Ticket } from '../src/entities/ticket.entity';
import { User } from '../src/entities/user.entity';
import { MediaFile } from '../src/entities/media-file.entity';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';
import { TicketStatus, TicketPriority } from '../src/entities/ticket.entity';

describe('TicketService - Technician Methods', () => {
  let service: TicketService;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let mediaFileRepository: Repository<MediaFile>;
  let assignmentRepository: Repository<TicketAssignment>;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockTicketRepository = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockMediaFileRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockAssignmentRepository = {
    save: jest.fn(),
  };

  const mockHttpService = {
    post: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketService,
        {
          provide: getRepositoryToken(Ticket),
          useValue: mockTicketRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(MediaFile),
          useValue: mockMediaFileRepository,
        },
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: mockAssignmentRepository,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<TicketService>(TicketService);
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    mediaFileRepository = module.get<Repository<MediaFile>>(getRepositoryToken(MediaFile));
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTechnicianTickets', () => {
    const mockTechnicianId = 'technician-123';
    const mockQuery = {
      status: 'ASSIGNED',
      priority: 'HIGH',
      propertyId: 'property-123',
      page: 1,
      limit: 10,
    };

    it('should return technician tickets with pagination', async () => {
      const mockTickets = [
        {
          id: 'ticket-1',
          title: 'Test Ticket 1',
          description: 'Test Description',
          status: TicketStatus.ASSIGNED,
          priority: TicketPriority.HIGH,
          assigneeId: mockTechnicianId,
          propertyId: 'property-123',
          propertyName: 'Test Property',
          creator: { id: 'user-1', firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
          supervisor: { id: 'supervisor-1', firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com' },
          assignments: [
            { id: 'assignment-1', technicianId: mockTechnicianId, createdAt: new Date(), status: 'PENDING' }
          ],
          mediaFiles: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockTicketRepository.findAndCount.mockResolvedValue([mockTickets, 1]);

      const result = await service.getTechnicianTickets(mockTechnicianId, mockQuery);

      expect(mockTicketRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          assigneeId: mockTechnicianId,
          status: 'ASSIGNED',
          priority: 'HIGH',
          propertyId: 'property-123',
        },
        relations: ['creator', 'assignee', 'supervisor', 'assignments', 'mediaFiles'],
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 10,
      });

      expect(result).toEqual({
        tickets: expect.any(Array),
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      });
    });

    it('should handle empty results', async () => {
      mockTicketRepository.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.getTechnicianTickets(mockTechnicianId, mockQuery);

      expect(result).toEqual({
        tickets: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          pages: 0,
        },
      });
    });
  });

  describe('updateTicketStatus', () => {
    const mockTechnicianId = 'technician-123';
    const mockTicketId = 'ticket-123';
    const mockRequest = {
      status: TicketStatus.IN_PROGRESS,
      completionNotes: 'Test notes',
      finalMediaFiles: ['http://example.com/image.jpg'],
    };

    it('should update ticket status successfully', async () => {
      const mockTicket = {
        id: mockTicketId,
        title: 'Test Ticket',
        status: TicketStatus.ASSIGNED,
        assigneeId: mockTechnicianId,
        creator: { id: 'user-1', firstName: 'John', lastName: 'Doe' },
        supervisor: { id: 'supervisor-1', firstName: 'Jane', lastName: 'Smith' },
        assignments: [
          { id: 'assignment-1', technicianId: mockTechnicianId, notes: '' }
        ],
        updatedAt: new Date(),
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue({ ...mockTicket, status: TicketStatus.IN_PROGRESS });
      mockAssignmentRepository.save.mockResolvedValue({});
      mockMediaFileRepository.create.mockReturnValue({});
      mockMediaFileRepository.save.mockResolvedValue({});

      mockConfigService.get.mockReturnValue('http://localhost:3004');
      mockHttpService.post.mockReturnValue(of({ data: { success: true, notificationId: 'notif-1' } }));

      const result = await service.updateTicketStatus(mockTicketId, mockRequest, mockTechnicianId);

      expect(result).toEqual({
        success: true,
        ticketId: mockTicketId,
        newStatus: TicketStatus.IN_PROGRESS,
        updatedAt: expect.any(Date),
        notificationsSent: expect.any(Array),
      });

      expect(mockTicketRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: TicketStatus.IN_PROGRESS })
      );
    });

    it('should throw error if ticket not found or access denied', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateTicketStatus(mockTicketId, mockRequest, mockTechnicianId)
      ).rejects.toThrow('Ticket not found or access denied');
    });

    it('should throw error for invalid status transition', async () => {
      const mockTicket = {
        id: mockTicketId,
        status: TicketStatus.COMPLETED,
        assigneeId: mockTechnicianId,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);

      await expect(
        service.updateTicketStatus(mockTicketId, mockRequest, mockTechnicianId)
      ).rejects.toThrow('Cannot transition from COMPLETED to IN_PROGRESS');
    });

    it('should send completion notifications when status is COMPLETED', async () => {
      const mockTicket = {
        id: mockTicketId,
        title: 'Test Ticket',
        status: TicketStatus.IN_PROGRESS,
        assigneeId: mockTechnicianId,
        creatorId: 'user-1',
        supervisorId: 'supervisor-1',
        creator: { id: 'user-1', firstName: 'John', lastName: 'Doe' },
        supervisor: { id: 'supervisor-1', firstName: 'Jane', lastName: 'Smith' },
        assignments: [],
        updatedAt: new Date(),
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue({ ...mockTicket, status: TicketStatus.COMPLETED });

      mockConfigService.get.mockReturnValue('http://localhost:3004');
      mockHttpService.post.mockReturnValue(of({ data: { success: true, notificationId: 'notif-1' } }));

      const completeRequest = { ...mockRequest, status: TicketStatus.COMPLETED };
      const result = await service.updateTicketStatus(mockTicketId, completeRequest, mockTechnicianId);

      expect(result.notificationsSent).toHaveLength(2);
      expect(mockHttpService.post).toHaveBeenCalledTimes(2);
    });
  });

  describe('sendCompletionNotifications', () => {
    const mockTicket = {
      id: 'ticket-123',
      title: 'Test Ticket',
      propertyName: 'Test Property',
      creatorId: 'user-1',
      supervisorId: 'supervisor-1',
      assigneeId: 'technician-123',
    };

    it('should send notifications to both tenant and supervisor', async () => {
      mockConfigService.get.mockReturnValue('http://localhost:3004');
      mockHttpService.post.mockReturnValue(of({ data: { success: true, notificationId: 'notif-1' } }));

      const result = await (service as any).sendCompletionNotifications(mockTicket);

      expect(result).toHaveLength(2);
      expect(mockHttpService.post).toHaveBeenCalledTimes(2);
    });

    it('should handle notification service errors gracefully', async () => {
      mockConfigService.get.mockReturnValue('http://localhost:3004');
      mockHttpService.post.mockReturnValue(throwError(() => new Error('Network error')));

      const result = await (service as any).sendCompletionNotifications(mockTicket);

      expect(result).toHaveLength(0);
    });
  });
});