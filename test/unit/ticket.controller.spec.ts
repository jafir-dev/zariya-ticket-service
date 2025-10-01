import { Test, TestingModule } from '@nestjs/testing';
import { TicketController } from '../src/controllers/ticket.controller';
import { TicketService } from '../src/services/ticket.service';
import { JwtAuthGuard } from '../src/guards/jwt-auth.guard';
import { RolesGuard } from '../src/guards/roles.guard';
import { CreateTicketDto, UpdateTicketDto, TicketStatus, TicketPriority } from '../src/dto/create-ticket.dto';
import { Ticket } from '../src/entities/ticket.entity';

describe('TicketController', () => {
  let controller: TicketController;
  let service: TicketService;

  const mockTicketService = {
    createTicket: jest.fn(),
    getTickets: jest.fn(),
    getTicketById: jest.fn(),
    updateTicket: jest.fn(),
    deleteTicket: jest.fn(),
    assignTicket: jest.fn(),
    generateCompletionOtp: jest.fn(),
    verifyCompletionOtp: jest.fn(),
    completeTicket: jest.fn(),
    cancelTicket: jest.fn(),
    approveQuote: jest.fn(),
    declineQuote: jest.fn(),
    getTicketStats: jest.fn(),
  };

  const mockTicket: Ticket = {
    id: 'ticket-1',
    title: 'Test Ticket',
    description: 'Test Description',
    status: TicketStatus.NEW,
    priority: TicketPriority.MEDIUM,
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
    creator: { id: 'user-1', fullName: 'John Doe' },
    assignee: null,
    supervisor: { id: 'supervisor-1', fullName: 'Jane Smith' },
    mediaFiles: [],
  };

  const mockRequest = {
    user: {
      sub: 'user-1',
      email: 'test@example.com',
      role: 'TENANT',
    },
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
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<TicketController>(TicketController);
    service = module.get<TicketService>(TicketService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createTicket', () => {
    it('should create a new ticket', async () => {
      const createTicketDto: CreateTicketDto = {
        title: 'Test Ticket',
        description: 'Test Description',
        priority: TicketPriority.MEDIUM,
        category: 'Plumbing',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
          unitNumber: '101',
        },
      };

      mockTicketService.createTicket.mockResolvedValue(mockTicket);

      const result = await controller.createTicket(createTicketDto, mockRequest);

      expect(service.createTicket).toHaveBeenCalledWith(createTicketDto, 'user-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket created successfully',
        data: mockTicket,
      });
    });
  });

  describe('getTickets', () => {
    it('should return tickets with pagination', async () => {
      const query = {
        page: 1,
        limit: 10,
        status: TicketStatus.NEW,
      };

      const mockResponse = {
        tickets: [mockTicket],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      };

      mockTicketService.getTickets.mockResolvedValue(mockResponse);

      const result = await controller.getTickets(query, mockRequest);

      expect(service.getTickets).toHaveBeenCalledWith(query, 'user-1');
      expect(result).toEqual({
        success: true,
        message: 'Tickets retrieved successfully',
        data: mockResponse,
      });
    });
  });

  describe('getTicketById', () => {
    it('should return a specific ticket', async () => {
      mockTicketService.getTicketById.mockResolvedValue(mockTicket);

      const result = await controller.getTicketById('ticket-1', mockRequest);

      expect(service.getTicketById).toHaveBeenCalledWith('ticket-1', 'user-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket retrieved successfully',
        data: mockTicket,
      });
    });
  });

  describe('updateTicket', () => {
    it('should update a ticket', async () => {
      const updateTicketDto: UpdateTicketDto = {
        title: 'Updated Title',
        status: TicketStatus.IN_PROGRESS,
      };

      mockTicketService.updateTicket.mockResolvedValue({
        ...mockTicket,
        ...updateTicketDto,
      });

      const result = await controller.updateTicket('ticket-1', updateTicketDto, mockRequest);

      expect(service.updateTicket).toHaveBeenCalledWith('ticket-1', updateTicketDto, 'user-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket updated successfully',
        data: expect.any(Object),
      });
    });
  });

  describe('deleteTicket', () => {
    it('should delete a ticket', async () => {
      mockTicketService.deleteTicket.mockResolvedValue(undefined);

      const result = await controller.deleteTicket('ticket-1', mockRequest);

      expect(service.deleteTicket).toHaveBeenCalledWith('ticket-1', 'user-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket deleted successfully',
        data: null,
      });
    });
  });

  describe('assignTicket', () => {
    it('should assign a ticket to a user', async () => {
      const assignedTicket = {
        ...mockTicket,
        assigneeId: 'assignee-1',
        status: TicketStatus.ASSIGNED,
      };

      mockTicketService.assignTicket.mockResolvedValue(assignedTicket);

      const result = await controller.assignTicket('ticket-1', {
        assigneeId: 'assignee-1',
      });

      expect(service.assignTicket).toHaveBeenCalledWith('ticket-1', 'assignee-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket assigned successfully',
        data: assignedTicket,
      });
    });
  });

  describe('generateCompletionOtp', () => {
    it('should generate completion OTP', async () => {
      const otpResponse = { otp: '123456' };

      mockTicketService.generateCompletionOtp.mockResolvedValue(otpResponse);

      const result = await controller.generateCompletionOtp('ticket-1');

      expect(service.generateCompletionOtp).toHaveBeenCalledWith('ticket-1');
      expect(result).toEqual({
        success: true,
        message: 'Completion OTP generated successfully',
        data: otpResponse,
      });
    });
  });

  describe('verifyCompletionOtp', () => {
    it('should verify completion OTP', async () => {
      const verificationResponse = { isValid: true };

      mockTicketService.verifyCompletionOtp.mockResolvedValue(verificationResponse);

      const result = await controller.verifyCompletionOtp('ticket-1', {
        otp: '123456',
      });

      expect(service.verifyCompletionOtp).toHaveBeenCalledWith('ticket-1', '123456');
      expect(result).toEqual({
        success: true,
        message: 'OTP verified successfully',
        data: verificationResponse,
      });
    });
  });

  describe('completeTicket', () => {
    it('should complete a ticket with OTP', async () => {
      const completedTicket = {
        ...mockTicket,
        status: TicketStatus.COMPLETED,
        completedAt: new Date(),
      };

      mockTicketService.completeTicket.mockResolvedValue(completedTicket);

      const result = await controller.completeTicket('ticket-1', {
        completionOtp: '123456',
      });

      expect(service.completeTicket).toHaveBeenCalledWith('ticket-1', '123456');
      expect(result).toEqual({
        success: true,
        message: 'Ticket completed successfully',
        data: completedTicket,
      });
    });
  });

  describe('cancelTicket', () => {
    it('should cancel a ticket', async () => {
      const cancelledTicket = {
        ...mockTicket,
        status: TicketStatus.CANCELLED,
      };

      mockTicketService.cancelTicket.mockResolvedValue(cancelledTicket);

      const result = await controller.cancelTicket('ticket-1', {
        reason: 'No longer needed',
      });

      expect(service.cancelTicket).toHaveBeenCalledWith('ticket-1', 'No longer needed');
      expect(result).toEqual({
        success: true,
        message: 'Ticket cancelled successfully',
        data: cancelledTicket,
      });
    });
  });

  describe('approveQuote', () => {
    it('should approve a quote', async () => {
      const approvedTicket = {
        ...mockTicket,
        status: TicketStatus.QUOTE_APPROVED,
      };

      mockTicketService.approveQuote.mockResolvedValue(approvedTicket);

      const result = await controller.approveQuote('ticket-1');

      expect(service.approveQuote).toHaveBeenCalledWith('ticket-1');
      expect(result).toEqual({
        success: true,
        message: 'Quote approved successfully',
        data: approvedTicket,
      });
    });
  });

  describe('declineQuote', () => {
    it('should decline a quote', async () => {
      const declinedTicket = {
        ...mockTicket,
        status: TicketStatus.QUOTE_DECLINED,
      };

      mockTicketService.declineQuote.mockResolvedValue(declinedTicket);

      const result = await controller.declineQuote('ticket-1', {
        reason: 'Too expensive',
      });

      expect(service.declineQuote).toHaveBeenCalledWith('ticket-1', 'Too expensive');
      expect(result).toEqual({
        success: true,
        message: 'Quote declined successfully',
        data: declinedTicket,
      });
    });
  });

  describe('getTicketStats', () => {
    it('should return ticket statistics', async () => {
      const stats = {
        total: 10,
        new: 2,
        inProgress: 3,
        completed: 4,
        cancelled: 1,
      };

      mockTicketService.getTicketStats.mockResolvedValue(stats);

      const result = await controller.getTicketStats(mockRequest);

      expect(service.getTicketStats).toHaveBeenCalledWith('user-1');
      expect(result).toEqual({
        success: true,
        message: 'Ticket statistics retrieved successfully',
        data: stats,
      });
    });
  });
});