import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { TicketService } from '../src/services/ticket.service';
import { Ticket } from '../src/entities/ticket.entity';
import { MediaFile } from '../src/entities/media-file.entity';
import { User } from '../src/entities/user.entity';
import { SupervisorAssignmentException } from '../src/exceptions/ticket.exception';
import { CreateTicketDto } from '../src/dto/create-ticket.dto';
import { TicketLocation } from '../src/dto/ticket-location.dto';

describe('TicketService - User Service Integration', () => {
  let service: TicketService;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockTicketRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockHttpService = {
    get: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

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
          useValue: {},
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
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  describe('findSupervisorForProperty', () => {
    const propertyId = 'property-123';
    const mockSupervisor = {
      id: 'supervisor-1',
      email: 'supervisor@example.com',
      fullName: 'John Supervisor',
      role: 'SUPERVISOR',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should successfully fetch supervisor from User Service API', async () => {
      // Arrange
      const apiResponse = {
        data: {
          success: true,
          data: {
            id: 'supervisor-1',
            email: 'supervisor@example.com',
            fullName: 'John Supervisor',
            role: 'SUPERVISOR',
          },
        },
      };

      mockConfigService.get.mockReturnValue('http://localhost:3001');
      mockHttpService.get.mockReturnValue({ toPromise: jest.fn().mockResolvedValue(apiResponse) });

      // Act
      const result = await service['findSupervisorForProperty'](propertyId);

      // Assert
      expect(result).toEqual(
        expect.objectContaining({
          id: 'supervisor-1',
          email: 'supervisor@example.com',
          fullName: 'John Supervisor',
          role: 'SUPERVISOR',
        })
      );
      expect(httpService.get).toHaveBeenCalledWith('http://localhost:3001/properties/property-123/supervisor');
    });

    it('should fallback to local database when User Service API fails', async () => {
      // Arrange
      mockConfigService.get.mockReturnValue('http://localhost:3001');
      mockHttpService.get.mockReturnValue({
        toPromise: jest.fn().mockRejectedValue(new Error('API unavailable')),
      });
      mockUserRepository.findOne.mockResolvedValue(mockSupervisor);

      // Act
      const result = await service['findSupervisorForProperty'](propertyId);

      // Assert
      expect(result).toEqual(mockSupervisor);
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { role: 'SUPERVISOR' },
        order: { createdAt: 'ASC' },
      });
    });

    it('should throw SupervisorAssignmentException when no supervisor found', async () => {
      // Arrange
      mockConfigService.get.mockReturnValue('http://localhost:3001');
      mockHttpService.get.mockReturnValue({
        toPromise: jest.fn().mockRejectedValue(new Error('API unavailable')),
      });
      mockUserRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service['findSupervisorForProperty'](propertyId)).rejects.toThrow(
        SupervisorAssignmentException
      );
    });

    it('should handle API response with missing data structure', async () => {
      // Arrange
      const invalidApiResponse = {
        data: {
          success: false,
        },
      };

      mockConfigService.get.mockReturnValue('http://localhost:3001');
      mockHttpService.get.mockReturnValue({
        toPromise: jest.fn().mockResolvedValue(invalidApiResponse),
      });
      mockUserRepository.findOne.mockResolvedValue(mockSupervisor);

      // Act
      const result = await service['findSupervisorForProperty'](propertyId);

      // Assert
      expect(result).toEqual(mockSupervisor);
    });
  });

  describe('create ticket with supervisor assignment', () => {
    const createTicketDto: CreateTicketDto = {
      title: 'Test Ticket',
      description: 'Test Description',
      priority: 'MEDIUM' as any,
      location: {
        propertyId: 'property-123',
        propertyName: 'Test Property',
      },
    };
    const creatorId = 'user-123';

    it('should create ticket with supervisor from User Service', async () => {
      // Arrange
      const apiResponse = {
        data: {
          success: true,
          data: {
            id: 'supervisor-1',
            email: 'supervisor@example.com',
            fullName: 'John Supervisor',
            role: 'SUPERVISOR',
          },
        },
      };

      const mockCreator = {
        id: creatorId,
        email: 'user@example.com',
        fullName: 'Test User',
        role: 'TENANT',
      };

      const createdTicket = {
        id: 'ticket-123',
        ...createTicketDto,
        supervisorId: 'supervisor-1',
        creatorId,
        status: 'NEW',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConfigService.get.mockReturnValue('http://localhost:3001');
      mockHttpService.get.mockReturnValue({ toPromise: jest.fn().mockResolvedValue(apiResponse) });
      mockUserRepository.findOne.mockResolvedValue(mockCreator);
      mockTicketRepository.create.mockReturnValue(createdTicket);
      mockTicketRepository.save.mockResolvedValue(createdTicket);

      // Act
      const result = await service.create(createTicketDto, creatorId);

      // Assert
      expect(result).toEqual(createdTicket);
      expect(result.supervisorId).toBe('supervisor-1');
      expect(ticketRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          supervisorId: 'supervisor-1',
        })
      );
    });
  });
});