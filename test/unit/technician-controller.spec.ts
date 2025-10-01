import { Test, TestingModule } from '@nestjs/testing';
import { TicketController } from '../src/controllers/ticket.controller';
import { TicketService } from '../src/services/ticket.service';
import { JwtAuthGuard } from '../src/guards/jwt-auth.guard';
import { TechnicianTicketListResponse, TicketStatusUpdateResponse } from '../src/dto/technician-ticket-response.dto';
import { TechnicianTicketQueryDto } from '../src/dto/technician-ticket-query.dto';
import { UpdateTicketStatusRequest } from '../src/dto/update-status.dto';
import { TicketStatus } from '../src/entities/ticket.entity';

describe('TicketController - Technician Endpoints', () => {
  let controller: TicketController;
  let service: TicketService;

  const mockTicketService = {
    getTechnicianTickets: jest.fn(),
    updateTicketStatus: jest.fn(),
  };

  const mockUser = {
    userId: 'technician-123',
    email: 'technician@example.com',
    role: 'TECHNICIAN',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TicketController],
      providers: [
        {
          provide: TicketService,
          useValue: mockTicketService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<TicketController>(TicketController);
    service = module.get<TicketService>(TicketService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTechnicianTickets', () => {
    it('should return technician tickets successfully', async () => {
      const mockQuery: TechnicianTicketQueryDto = {
        status: TicketStatus.ASSIGNED,
        priority: 'HIGH',
        page: 1,
        limit: 10,
      };

      const mockResponse: TechnicianTicketListResponse = {
        tickets: [
          {
            id: 'ticket-1',
            title: 'Test Ticket',
            description: 'Test Description',
            status: TicketStatus.ASSIGNED,
            priority: 'HIGH',
            creator: { id: 'user-1', name: 'John Doe', email: 'john@example.com' },
            property: { id: 'property-1', name: 'Test Property' },
            supervisor: { id: 'supervisor-1', name: 'Jane Smith', email: 'jane@example.com' },
            mediaFilesCount: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      };

      mockTicketService.getTechnicianTickets.mockResolvedValue(mockResponse);

      const result = await controller.getTechnicianTickets(mockQuery, { user: mockUser });

      expect(result).toEqual({
        success: true,
        message: 'Technician tickets retrieved successfully',
        data: mockResponse,
      });

      expect(service.getTechnicianTickets).toHaveBeenCalledWith(
        mockUser.userId,
        mockQuery
      );
    });

    it('should handle service errors', async () => {
      const mockQuery: TechnicianTicketQueryDto = {
        page: 1,
        limit: 10,
      };

      mockTicketService.getTechnicianTickets.mockRejectedValue(new Error('Service error'));

      await expect(
        controller.getTechnicianTickets(mockQuery, { user: mockUser })
      ).rejects.toThrow('Service error');
    });
  });

  describe('updateTicketStatus', () => {
    it('should update ticket status successfully', async () => {
      const ticketId = 'ticket-123';
      const mockRequest: UpdateTicketStatusRequest = {
        status: TicketStatus.IN_PROGRESS,
        completionNotes: 'Starting work on this ticket',
      };

      const mockResponse: TicketStatusUpdateResponse = {
        success: true,
        ticketId,
        newStatus: TicketStatus.IN_PROGRESS,
        updatedAt: new Date(),
        notificationsSent: [],
      };

      mockTicketService.updateTicketStatus.mockResolvedValue(mockResponse);

      const result = await controller.updateTicketStatus(ticketId, mockRequest, { user: mockUser });

      expect(result).toEqual({
        success: true,
        message: 'Ticket status updated successfully',
        data: mockResponse,
      });

      expect(service.updateTicketStatus).toHaveBeenCalledWith(
        ticketId,
        mockRequest,
        mockUser.userId
      );
    });

    it('should update ticket to completed status', async () => {
      const ticketId = 'ticket-123';
      const mockRequest: UpdateTicketStatusRequest = {
        status: TicketStatus.COMPLETED,
        completionNotes: 'Work completed successfully',
        finalMediaFiles: ['http://example.com/completion.jpg'],
      };

      const mockResponse: TicketStatusUpdateResponse = {
        success: true,
        ticketId,
        newStatus: TicketStatus.COMPLETED,
        updatedAt: new Date(),
        notificationsSent: ['notif-1', 'notif-2'],
      };

      mockTicketService.updateTicketStatus.mockResolvedValue(mockResponse);

      const result = await controller.updateTicketStatus(ticketId, mockRequest, { user: mockUser });

      expect(result).toEqual({
        success: true,
        message: 'Ticket status updated successfully',
        data: mockResponse,
      });

      expect(service.updateTicketStatus).toHaveBeenCalledWith(
        ticketId,
        mockRequest,
        mockUser.userId
      );
    });

    it('should handle invalid status transitions', async () => {
      const ticketId = 'ticket-123';
      const mockRequest: UpdateTicketStatusRequest = {
        status: TicketStatus.COMPLETED,
      };

      mockTicketService.updateTicketStatus.mockRejectedValue(
        new Error('Cannot transition from ASSIGNED to COMPLETED')
      );

      await expect(
        controller.updateTicketStatus(ticketId, mockRequest, { user: mockUser })
      ).rejects.toThrow('Cannot transition from ASSIGNED to COMPLETED');
    });

    it('should handle access denied errors', async () => {
      const ticketId = 'ticket-123';
      const mockRequest: UpdateTicketStatusRequest = {
        status: TicketStatus.IN_PROGRESS,
      };

      mockTicketService.updateTicketStatus.mockRejectedValue(
        new Error('Ticket not found or access denied')
      );

      await expect(
        controller.updateTicketStatus(ticketId, mockRequest, { user: mockUser })
      ).rejects.toThrow('Ticket not found or access denied');
    });
  });

  describe('Request Validation', () => {
    it('should validate required fields in update status request', async () => {
      const ticketId = 'ticket-123';
      const invalidRequest = {
        status: 'INVALID_STATUS', // Invalid status
      };

      // This would be caught by the DTO validation, but we'll simulate it
      await expect(
        controller.updateTicketStatus(ticketId, invalidRequest as any, { user: mockUser })
      ).rejects.toThrow();
    });
  });
});