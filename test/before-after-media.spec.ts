import { Test, TestingModule } from '@nestjs/testing';
import { TicketService } from '../src/services/ticket.service';
import { Repository } from 'typeorm';
import { Ticket } from '../src/entities/ticket.entity';
import { MediaFile } from '../src/entities/media-file.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { AxiosResponse } from 'axios';
import { MediaCategory } from '@zariya/file-service';

describe('TicketService - Before/After Media', () => {
  let service: TicketService;
  let ticketRepository: Repository<Ticket>;
  let mediaFileRepository: Repository<MediaFile>;
  let httpService: HttpService;

  const mockTicket = {
    id: 'ticket-123',
    title: 'Test Ticket',
    description: 'Test Description',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    createdBy: 'user-123',
    property: {
      id: 'prop-123',
      name: 'Test Property',
    },
    creator: {
      id: 'user-123',
      name: 'Test User',
      email: 'test@example.com',
    },
    supervisor: {
      id: 'supervisor-123',
      name: 'Test Supervisor',
      email: 'supervisor@example.com',
    },
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
  };

  const mockMediaFiles = [
    {
      id: 'media-1',
      originalFilename: 'before-image.jpg',
      fileSize: 1024,
      mimeType: 'image/jpeg',
      category: MediaCategory.BEFORE_PHOTO,
      storagePath: '/uploads/2024/01/15/ticket-123/before/before-image.jpg',
      ticketId: 'ticket-123',
      uploadedBy: 'tech-123',
      createdAt: '2024-01-15T10:00:00Z',
      metadata: {
        width: 1920,
        height: 1080,
      },
    },
    {
      id: 'media-2',
      originalFilename: 'after-image.jpg',
      fileSize: 2048,
      mimeType: 'image/jpeg',
      category: MediaCategory.AFTER_PHOTO,
      storagePath: '/uploads/2024/01/15/ticket-123/after/after-image.jpg',
      ticketId: 'ticket-123',
      uploadedBy: 'tech-123',
      createdAt: '2024-01-15T11:00:00Z',
      metadata: {
        width: 1920,
        height: 1080,
      },
    },
    {
      id: 'media-3',
      originalFilename: 'before-video.mp4',
      fileSize: 5120,
      mimeType: 'video/mp4',
      category: MediaCategory.BEFORE_VIDEO,
      storagePath: '/uploads/2024/01/15/ticket-123/before/before-video.mp4',
      ticketId: 'ticket-123',
      uploadedBy: 'tech-123',
      createdAt: '2024-01-15T12:00:00Z',
      metadata: {
        width: 1280,
        height: 720,
        duration: 30,
      },
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketService,
        {
          provide: getRepositoryToken(Ticket),
          useValue: {
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(MediaFile),
          useValue: {
            find: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: any) => defaultValue),
          },
        },
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            delete: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TicketService>(TicketService);
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    mediaFileRepository = module.get<Repository<MediaFile>>(getRepositoryToken(MediaFile));
    httpService = module.get<HttpService>(HttpService);
  });

  describe('getBeforeMediaForTicket', () => {
    it('should return before media files for a ticket', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      // Mock ticket existence check
      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      // Mock media files
      (mediaFileRepository.find as jest.Mock).mockResolvedValue([
        mockMediaFiles[0], // BEFORE_PHOTO
        mockMediaFiles[2], // BEFORE_VIDEO
      ]);

      // Mock file service API call
      const mockApiResponse: AxiosResponse = {
        data: {
          success: true,
          data: {
            files: [mockMediaFiles[0], mockMediaFiles[2]],
            total: 2,
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      };
      jest.spyOn(httpService, 'get').mockReturnValue(of(mockApiResponse));

      const result = await service.getBeforeMediaForTicket(ticketId, userId);

      expect(result).toHaveLength(2);
      expect(result[0].category).toBe(MediaCategory.BEFORE_PHOTO);
      expect(result[1].category).toBe(MediaCategory.BEFORE_VIDEO);
    });

    it('should throw NotFoundException when ticket does not exist', async () => {
      const ticketId = 'non-existent-ticket';
      const userId = 'tech-123';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.getBeforeMediaForTicket(ticketId, userId))
        .rejects.toThrow('Ticket not found');
    });
  });

  describe('getAfterMediaForTicket', () => {
    it('should return after media files for a ticket', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      // Mock file service API call
      const mockApiResponse: AxiosResponse = {
        data: {
          success: true,
          data: {
            files: [mockMediaFiles[1]], // AFTER_PHOTO
            total: 1,
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      };
      jest.spyOn(httpService, 'get').mockReturnValue(of(mockApiResponse));

      const result = await service.getAfterMediaForTicket(ticketId, userId);

      expect(result).toHaveLength(1);
      expect(result[0].category).toBe(MediaCategory.AFTER_PHOTO);
    });
  });

  describe('validateBeforeAfterMediaAccess', () => {
    it('should allow technician to access before media for assigned ticket', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      const ticketWithAssignment = {
        ...mockTicket,
        assignment: {
          technicianId: 'tech-123',
          assignedAt: '2024-01-15T10:00:00Z',
          status: 'ASSIGNED',
        },
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(ticketWithAssignment);

      await expect(service.validateBeforeAfterMediaAccess(ticketId, userId, 'before'))
        .resolves.not.toThrow();
    });

    it('should prevent unauthorized access to before media', async () => {
      const ticketId = 'ticket-123';
      const userId = 'unauthorized-user';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await expect(service.validateBeforeAfterMediaAccess(ticketId, userId, 'before'))
        .rejects.toThrow('Unauthorized to access before media for this ticket');
    });

    it('should allow after media access only when before media exists', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      // Mock no before media files
      jest.spyOn(service, 'getBeforeMediaForTicket').mockResolvedValue([]);

      await expect(service.validateBeforeAfterMediaAccess(ticketId, userId, 'after'))
        .rejects.toThrow('Before media must be uploaded before after media');
    });
  });

  describe('associateBeforeAfterMedia', () => {
    it('should successfully associate media files as before media', async () => {
      const ticketId = 'ticket-123';
      const mediaFileIds = ['media-1', 'media-2'];
      const userId = 'tech-123';
      const mediaType = 'before';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (mediaFileRepository.find as jest.Mock).mockResolvedValue(mockMediaFiles);

      const mockApiResponse: AxiosResponse = {
        data: {
          success: true,
          data: { associatedCount: 2 },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      };
      jest.spyOn(httpService, 'post').mockReturnValue(of(mockApiResponse));

      const result = await service.associateBeforeAfterMedia(ticketId, mediaFileIds, userId, mediaType);

      expect(result).toBe(true);
    });

    it('should throw error when no media files are provided', async () => {
      const ticketId = 'ticket-123';
      const mediaFileIds: string[] = [];
      const userId = 'tech-123';
      const mediaType = 'before';

      await expect(service.associateBeforeAfterMedia(ticketId, mediaFileIds, userId, mediaType))
        .rejects.toThrow('No media files provided for association');
    });
  });

  describe('getBeforeAfterMediaSummary', () => {
    it('should return correct summary with before and after media', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      jest.spyOn(service, 'getBeforeMediaForTicket').mockResolvedValue([
        mockMediaFiles[0], // BEFORE_PHOTO
        mockMediaFiles[2], // BEFORE_VIDEO
      ]);

      jest.spyOn(service, 'getAfterMediaForTicket').mockResolvedValue([
        mockMediaFiles[1], // AFTER_PHOTO
      ]);

      const result = await service.getBeforeAfterMediaSummary(ticketId, userId);

      expect(result.beforeCount).toBe(2);
      expect(result.afterCount).toBe(1);
      expect(result.hasCompleteBeforeAfter).toBe(true);
      expect(result.beforeFiles).toHaveLength(2);
      expect(result.afterFiles).toHaveLength(1);
    });

    it('should return summary with incomplete before/after pair', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      jest.spyOn(service, 'getBeforeMediaForTicket').mockResolvedValue([
        mockMediaFiles[0], // BEFORE_PHOTO
      ]);

      jest.spyOn(service, 'getAfterMediaForTicket').mockResolvedValue([]);

      const result = await service.getBeforeAfterMediaSummary(ticketId, userId);

      expect(result.beforeCount).toBe(1);
      expect(result.afterCount).toBe(0);
      expect(result.hasCompleteBeforeAfter).toBe(false);
    });

    it('should throw error when ticket does not exist', async () => {
      const ticketId = 'non-existent-ticket';
      const userId = 'tech-123';

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.getBeforeAfterMediaSummary(ticketId, userId))
        .rejects.toThrow('Ticket not found');
    });
  });

  describe('updateBeforeAfterMediaMetadata', () => {
    it('should successfully update media metadata', async () => {
      const ticketId = 'ticket-123';
      const mediaFileId = 'media-1';
      const userId = 'tech-123';
      const metadata = {
        description: 'Updated description',
        location: 'Building A, Floor 2',
        workPerformed: 'Repaired damaged fixture',
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);

      const mockApiResponse: AxiosResponse = {
        data: {
          success: true,
          data: { updated: true },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      };
      jest.spyOn(httpService, 'put').mockReturnValue(of(mockApiResponse));

      const result = await service.updateBeforeAfterMediaMetadata(ticketId, mediaFileId, metadata, userId);

      expect(result).toBe(true);
    });

    it('should throw error when media file is not found', async () => {
      const ticketId = 'ticket-123';
      const mediaFileId = 'non-existent-media';
      const userId = 'tech-123';
      const metadata = { description: 'Updated description' };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(mockTicket);
      (mediaFileRepository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.updateBeforeAfterMediaMetadata(ticketId, mediaFileId, metadata, userId))
        .rejects.toThrow('Media file not found');
    });
  });

  describe('validateBeforeAfterWorkflow', () => {
    it('should validate correct before/after workflow', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      const ticketWithAssignment = {
        ...mockTicket,
        assignment: {
          technicianId: 'tech-123',
          assignedAt: '2024-01-15T10:00:00Z',
          status: 'IN_PROGRESS',
        },
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(ticketWithAssignment);

      jest.spyOn(service, 'getBeforeMediaForTicket').mockResolvedValue([mockMediaFiles[0]]);
      jest.spyOn(service, 'getAfterMediaForTicket').mockResolvedValue([mockMediaFiles[1]]);

      const result = await service.validateBeforeAfterWorkflow(ticketId, userId);

      expect(result.isValid).toBe(true);
      expect(result.issues).toHaveLength(0);
    });

    it('should detect workflow issues', async () => {
      const ticketId = 'ticket-123';
      const userId = 'tech-123';

      const ticketWithAssignment = {
        ...mockTicket,
        assignment: {
          technicianId: 'tech-123',
          assignedAt: '2024-01-15T10:00:00Z',
          status: 'IN_PROGRESS',
        },
      };

      (ticketRepository.findOne as jest.Mock).mockResolvedValue(ticketWithAssignment);

      // Mock no before media
      jest.spyOn(service, 'getBeforeMediaForTicket').mockResolvedValue([]);
      // Mock after media exists (which is invalid)
      jest.spyOn(service, 'getAfterMediaForTicket').mockResolvedValue([mockMediaFiles[1]]);

      const result = await service.validateBeforeAfterWorkflow(ticketId, userId);

      expect(result.isValid).toBe(false);
      expect(result.issues).toContain('After media exists but no before media found');
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });
});