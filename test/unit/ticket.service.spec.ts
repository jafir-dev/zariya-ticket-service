import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketService } from '../src/services/ticket.service';
import { Ticket } from '../src/entities/ticket.entity';
import { MediaFile } from '../src/entities/media-file.entity';
import { User } from '../src/entities/user.entity';
import { TicketStatus } from '../src/dto/create-ticket.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('TicketService', () => {
  let service: TicketService;
  let ticketRepository: Repository<Ticket>;
  let mediaFileRepository: Repository<MediaFile>;
  let userRepository: Repository<User>;

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockTicketRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockMediaFileRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    delete: jest.fn(),
  };

  const mockUser = {
    id: 'user-1',
    email: 'tenant@example.com',
    fullName: 'John Doe',
    role: 'TENANT',
  };

  const mockTicket = {
    id: 'ticket-1',
    title: 'Leaking Faucet',
    description: 'Kitchen sink faucet is leaking',
    status: TicketStatus.NEW,
    priority: 'MEDIUM',
    category: 'Plumbing',
    creatorId: 'user-1',
    assigneeId: null,
    supervisorId: 'supervisor-1',
    propertyId: 'property-1',
    propertyName: 'Test Property',
    unitNumber: '101',
    floor: '1',
    area: 'Kitchen',
    createdAt: new Date(),
    updatedAt: new Date(),
    creator: mockUser,
    assignee: null,
    supervisor: { id: 'supervisor-1', fullName: 'Jane Smith' },
    mediaFiles: [],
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
          provide: getRepositoryToken(MediaFile),
          useValue: mockMediaFileRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<TicketService>(TicketService);
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    mediaFileRepository = module.get<Repository<MediaFile>>(getRepositoryToken(MediaFile));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createTicket', () => {
    it('should create a new ticket successfully', async () => {
      const createTicketDto = {
        title: 'Leaking Faucet',
        description: 'Kitchen sink faucet is leaking',
        priority: 'MEDIUM',
        category: 'Plumbing',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
          unitNumber: '101',
          floor: '1',
          area: 'Kitchen',
        },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockTicketRepository.create.mockReturnValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue(mockTicket);

      const result = await service.createTicket(createTicketDto, 'user-1');

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'user-1' },
      });
      expect(mockTicketRepository.create).toHaveBeenCalledWith({
        ...createTicketDto,
        creatorId: 'user-1',
        supervisorId: expect.any(String),
        status: TicketStatus.NEW,
      });
      expect(result).toEqual(mockTicket);
    });

    it('should throw NotFoundException if user not found', async () => {
      const createTicketDto = {
        title: 'Leaking Faucet',
        description: 'Kitchen sink faucet is leaking',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.createTicket(createTicketDto, 'user-1'))
        .rejects.toThrow(NotFoundException);
    });

    it('should assign default priority if not provided', async () => {
      const createTicketDto = {
        title: 'Leaking Faucet',
        description: 'Kitchen sink faucet is leaking',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockTicketRepository.create.mockReturnValue({
        ...mockTicket,
        priority: 'MEDIUM',
      });
      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        priority: 'MEDIUM',
      });

      const result = await service.createTicket(createTicketDto, 'user-1');

      expect(result.priority).toBe('MEDIUM');
    });
  });

  describe('getTickets', () => {
    it('should return tickets for a user with filters', async () => {
      const query = {
        page: 1,
        limit: 10,
        status: TicketStatus.NEW,
        priority: 'HIGH',
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockTicket], 1]),
      };

      mockTicketRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getTickets(query, 'user-1');

      expect(result).toEqual({
        tickets: [mockTicket],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      });
    });

    it('should handle empty results', async () => {
      const query = {
        page: 1,
        limit: 10,
      };

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };

      mockTicketRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getTickets(query, 'user-1');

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

  describe('getTicketById', () => {
    it('should return a ticket by id', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);

      const result = await service.getTicketById('ticket-1', 'user-1');

      expect(mockTicketRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'ticket-1', creatorId: 'user-1' },
        relations: ['creator', 'assignee', 'supervisor', 'mediaFiles'],
      });
      expect(result).toEqual(mockTicket);
    });

    it('should throw NotFoundException if ticket not found', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.getTicketById('ticket-1', 'user-1'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('updateTicket', () => {
    it('should update a ticket successfully', async () => {
      const updateTicketDto = {
        title: 'Updated Title',
        status: TicketStatus.IN_PROGRESS,
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        ...updateTicketDto,
      });

      const result = await service.updateTicket('ticket-1', updateTicketDto, 'user-1');

      expect(mockTicketRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'ticket-1', creatorId: 'user-1' },
      });
      expect(result).toEqual({
        ...mockTicket,
        ...updateTicketDto,
      });
    });

    it('should throw NotFoundException if ticket not found', async () => {
      const updateTicketDto = {
        title: 'Updated Title',
      };

      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.updateTicket('ticket-1', updateTicketDto, 'user-1'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteTicket', () => {
    it('should delete a ticket successfully', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.delete.mockResolvedValue({ affected: 1 });

      await service.deleteTicket('ticket-1', 'user-1');

      expect(mockTicketRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'ticket-1', creatorId: 'user-1' },
      });
      expect(mockTicketRepository.delete).toHaveBeenCalledWith('ticket-1');
    });

    it('should throw NotFoundException if ticket not found', async () => {
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteTicket('ticket-1', 'user-1'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('assignTicket', () => {
    it('should assign a ticket to a user', async () => {
      const mockAssignee = {
        id: 'assignee-1',
        email: 'technician@example.com',
        fullName: 'Tech User',
        role: 'TECHNICIAN',
      };

      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(mockAssignee);
      mockTicketRepository.save.mockResolvedValue({
        ...mockTicket,
        assigneeId: 'assignee-1',
        assignee: mockAssignee,
        status: TicketStatus.ASSIGNED,
      });

      const result = await service.assignTicket('ticket-1', 'assignee-1');

      expect(result.assigneeId).toBe('assignee-1');
      expect(result.status).toBe(TicketStatus.ASSIGNED);
    });

    it('should throw NotFoundException if assignee not found', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.assignTicket('ticket-1', 'assignee-1'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('generateCompletionOtp', () => {
    it('should generate completion OTP for a ticket', async () => {
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue(mockTicket);

      const result = await service.generateCompletionOtp('ticket-1');

      expect(result).toHaveProperty('otp');
      expect(result.otp).toHaveLength(6);
      expect(result.otp).toMatch(/^\d{6}$/);
    });

    it('should throw BadRequestException if ticket is not in progress', async () => {
      const newTicket = { ...mockTicket, status: TicketStatus.NEW };
      mockTicketRepository.findOne.mockResolvedValue(newTicket);

      await expect(service.generateCompletionOtp('ticket-1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('verifyCompletionOtp', () => {
    it('should verify correct completion OTP', async () => {
      const ticketWithOtp = {
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
        completionOtp: '123456',
        completionOtpExpires: new Date(Date.now() + 300000), // 5 minutes from now
      };

      mockTicketRepository.findOne.mockResolvedValue(ticketWithOtp);

      const result = await service.verifyCompletionOtp('ticket-1', '123456');

      expect(result.isValid).toBe(true);
    });

    it('should reject incorrect completion OTP', async () => {
      const ticketWithOtp = {
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
        completionOtp: '123456',
        completionOtpExpires: new Date(Date.now() + 300000),
      };

      mockTicketRepository.findOne.mockResolvedValue(ticketWithOtp);

      const result = await service.verifyCompletionOtp('ticket-1', 'wrongotp');

      expect(result.isValid).toBe(false);
    });

    it('should reject expired OTP', async () => {
      const ticketWithOtp = {
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
        completionOtp: '123456',
        completionOtpExpires: new Date(Date.now() - 300000), // 5 minutes ago
      };

      mockTicketRepository.findOne.mockResolvedValue(ticketWithOtp);

      const result = await service.verifyCompletionOtp('ticket-1', '123456');

      expect(result.isValid).toBe(false);
    });
  });

  describe('completeTicket', () => {
    it('should complete ticket with valid OTP', async () => {
      const ticketWithOtp = {
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
        completionOtp: '123456',
        completionOtpExpires: new Date(Date.now() + 300000),
      };

      mockTicketRepository.findOne.mockResolvedValue(ticketWithOtp);
      mockTicketRepository.save.mockResolvedValue({
        ...ticketWithOtp,
        status: TicketStatus.COMPLETED,
        completionOtp: null,
        completionOtpExpires: null,
        completedAt: new Date(),
      });

      const result = await service.completeTicket('ticket-1', '123456');

      expect(result.status).toBe(TicketStatus.COMPLETED);
      expect(result.completionOtp).toBeNull();
    });

    it('should throw BadRequestException for invalid OTP', async () => {
      const ticketWithOtp = {
        ...mockTicket,
        status: TicketStatus.IN_PROGRESS,
        completionOtp: '123456',
        completionOtpExpires: new Date(Date.now() + 300000),
      };

      mockTicketRepository.findOne.mockResolvedValue(ticketWithOtp);

      await expect(service.completeTicket('ticket-1', 'wrongotp'))
        .rejects.toThrow(BadRequestException);
    });
  });
});