import { Injectable, Logger, HttpStatus, NotFoundException, BadRequestException } from '@nestjs/common';
// import { EventEmitter2 } from '@nestjs/event-emitter'; // TODO: Re-enable events when needed
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity';
import { MediaFile, MediaCategory } from '../entities/media-file.entity';
import { User, UserRole } from '../entities/user.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { GetTicketsQueryDto } from '../dto/get-tickets-query.dto';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { SupervisorTicketListResponse, SupervisorTicketResponse } from '../dto/supervisor-ticket-response.dto';
import { AssignTechnicianRequest, AssignTechnicianResponse, TechnicianListResponse } from '../dto/assign-technician.dto';
import { TechnicianTicketQueryDto, TechnicianTicketListResponse } from '../dto/technician-ticket-response.dto';
import { UpdateTicketStatusRequest, TicketStatusUpdateResponse } from '../dto/update-status.dto';
import { CreateQuoteRequest } from '../dto/create-quote.dto';
import { QuoteResponse } from '../dto/quote-response.dto';
import { QuoteService } from './quote.service';
import { v4 as uuidv4 } from 'uuid';
import { ConfigService } from '@nestjs/config';
import {
  TicketNotFoundException,
  SupervisorAssignmentException,
  TicketValidationException,
  InvalidTicketStatusException,
  UnauthorizedTicketAccessException,
} from '../exceptions/ticket.exception';

@Injectable()
export class TicketService {
  private readonly logger = new Logger(TicketService.name);

  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(MediaFile)
    private readonly mediaFileRepository: Repository<MediaFile>,
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    private readonly quoteService: QuoteService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    // private readonly eventEmitter: EventEmitter2, // TODO: Re-enable events when needed
  ) {}

  async create(createTicketDto: CreateTicketDto, creatorId: string): Promise<Ticket> {
    this.logger.log(`Creating ticket for user ${creatorId}`);

    // Verify creator exists
    const creator = await this.userRepository.findOne({ where: { id: creatorId } });
    if (!creator) {
      throw new TicketValidationException([
        { field: 'creatorId', message: 'Creator user not found', code: 'INVALID_USER_ID' },
      ]);
    }

    // Find supervisor for the property (this would integrate with User Service)
    const supervisor = await this.findSupervisorForProperty(createTicketDto.location.propertyId);

    const ticket = this.ticketRepository.create({
      id: uuidv4(),
      title: createTicketDto.title,
      description: createTicketDto.description,
      priority: createTicketDto.priority || TicketPriority.MEDIUM,
      category: createTicketDto.category,
      creatorId: creatorId,
      supervisorId: supervisor.id,
      propertyId: createTicketDto.location.propertyId,
      propertyName: createTicketDto.location.propertyName,
      unitNumber: createTicketDto.location.unitNumber,
      floor: createTicketDto.location.floor,
      area: createTicketDto.location.area,
      status: TicketStatus.NEW,
    });

    const savedTicket = await this.ticketRepository.save(ticket);
    this.logger.log(`Ticket created successfully with ID ${savedTicket.id}`);

    // Handle media file associations (including videos)
    if (createTicketDto.mediaFileIds && createTicketDto.mediaFileIds.length > 0) {
      await this.associateMediaFilesWithTicket(savedTicket.id, createTicketDto.mediaFileIds, creatorId);
    }

    return savedTicket;
  }

  async findAll(query: GetTicketsQueryDto, userId?: string): Promise<{ tickets: Ticket[]; total: number }> {
    this.logger.log(`Finding tickets with query: ${JSON.stringify(query)}`);

    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC', ...filters } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.ticketRepository.createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.creator', 'creator')
      .leftJoinAndSelect('ticket.assignee', 'assignee')
      .leftJoinAndSelect('ticket.supervisor', 'supervisor')
      .leftJoinAndSelect('ticket.mediaFiles', 'mediaFiles');

    // Apply filters
    if (filters.status) {
      queryBuilder.andWhere('ticket.status = :status', { status: filters.status });
    }
    if (filters.priority) {
      queryBuilder.andWhere('ticket.priority = :priority', { priority: filters.priority });
    }
    if (filters.category) {
      queryBuilder.andWhere('ticket.category = :category', { category: filters.category });
    }
    if (filters.propertyId) {
      queryBuilder.andWhere('ticket.propertyId = :propertyId', { propertyId: filters.propertyId });
    }
    if (userId) {
      // Filter by user's tickets (creator, assignee, or supervisor)
      queryBuilder.andWhere(
        '(ticket.creatorId = :userId OR ticket.assigneeId = :userId OR ticket.supervisorId = :userId)',
        { userId }
      );
    }

    // Apply sorting
    const sortField = sortBy === 'createdAt' ? 'ticket.createdAt' : `ticket.${sortBy}`;
    queryBuilder.orderBy(sortField, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(skip).take(limit);

    const tickets = await queryBuilder.getMany();

    return { tickets, total };
  }

  async findOne(id: string, userId?: string): Promise<Ticket> {
    this.logger.log(`Finding ticket with ID ${id}`);

    const queryBuilder = this.ticketRepository.createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.creator', 'creator')
      .leftJoinAndSelect('ticket.assignee', 'assignee')
      .leftJoinAndSelect('ticket.supervisor', 'supervisor')
      .leftJoinAndSelect('ticket.mediaFiles', 'mediaFiles')
      .where('ticket.id = :id', { id });

    const ticket = await queryBuilder.getOne();

    if (!ticket) {
      throw new NotFoundException(`Ticket with ID ${id} not found`);
    }

    // Optional: Check if user has access to this ticket
    if (userId && ticket.creatorId !== userId && ticket.assigneeId !== userId && ticket.supervisorId !== userId) {
      throw new BadRequestException('Access denied to this ticket');
    }

    return ticket;
  }

  async update(id: string, updateTicketDto: UpdateTicketDto, userId?: string): Promise<Ticket> {
    this.logger.log(`Updating ticket with ID ${id}`);

    const ticket = await this.findOne(id, userId);

    // Validate status transitions
    if (updateTicketDto.status && updateTicketDto.status !== ticket.status) {
      this.validateStatusTransition(ticket.status, updateTicketDto.status);
    }

    // Update ticket properties
    Object.assign(ticket, updateTicketDto);

    const updatedTicket = await this.ticketRepository.save(ticket);
    this.logger.log(`Ticket updated successfully`);

    return updatedTicket;
  }

  async remove(id: string, userId?: string): Promise<void> {
    this.logger.log(`Deleting ticket with ID ${id}`);

    const ticket = await this.findOne(id, userId);

    // Only allow deletion of tickets with NEW status
    if (ticket.status !== TicketStatus.NEW) {
      throw new BadRequestException('Only tickets with NEW status can be deleted');
    }

    await this.ticketRepository.remove(ticket);
    this.logger.log(`Ticket deleted successfully`);
  }

  async assignTicket(id: string, assigneeId: string, userId: string): Promise<Ticket> {
    this.logger.log(`Assigning ticket ${id} to user ${assigneeId}`);

    const ticket = await this.findOne(id, userId);
    const assignee = await this.userRepository.findOne({ where: { id: assigneeId } });

    if (!assignee) {
      throw new TicketValidationException([
        { field: 'assigneeId', message: 'Assignee user not found', code: 'INVALID_ASSIGNEE_ID' },
      ]);
    }

    ticket.assigneeId = assigneeId;
    ticket.status = TicketStatus.ASSIGNED;

    const updatedTicket = await this.ticketRepository.save(ticket);
    this.logger.log(`Ticket assigned successfully`);

    return updatedTicket;
  }

  async generateCompletionOtp(id: string, userId: string): Promise<{ otp: string }> {
    this.logger.log(`Generating completion OTP for ticket ${id}`);

    const ticket = await this.findOne(id, userId);

    // Only allow OTP generation for tickets in progress
    if (ticket.status !== TicketStatus.IN_PROGRESS) {
      throw new BadRequestException('OTP can only be generated for tickets in progress');
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    ticket.completionOtp = otp;

    await this.ticketRepository.save(ticket);
    this.logger.log(`Completion OTP generated successfully`);

    return { otp };
  }

  async verifyCompletionOtp(id: string, otp: string): Promise<boolean> {
    this.logger.log(`Verifying completion OTP for ticket ${id}`);

    const ticket = await this.findOne(id);

    if (!ticket.completionOtp || ticket.completionOtp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // Clear OTP after successful verification
    ticket.completionOtp = null;
    ticket.status = TicketStatus.COMPLETED;

    await this.ticketRepository.save(ticket);
    this.logger.log(`OTP verified successfully, ticket completed`);

    return true;
  }

  private async findSupervisorForProperty(propertyId: string): Promise<User> {
    try {
      // Try to get supervisor from User Service API first
      const userServiceUrl = this.configService.get<string>('USER_SERVICE_URL', 'http://localhost:3001');
      const response = await this.httpService
        .get(`${userServiceUrl}/properties/${propertyId}/supervisor`)
        .toPromise();

      if (response && response.data && response.data.success) {
        // Create a minimal User object from the API response
        const supervisorData = response.data.data;
        return {
          id: supervisorData.id,
          email: supervisorData.email,
          fullName: supervisorData.fullName,
          role: supervisorData.role,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as User;
      }
    } catch (error) {
      this.logger.warn(`Failed to fetch supervisor from User Service: ${error.message}. Falling back to local database.`);
    }

    // Fallback to local database if User Service is unavailable
    const supervisor = await this.userRepository.findOne({
      where: { role: UserRole.SUPERVISOR },
      order: { createdAt: 'ASC' }
    });

    if (!supervisor) {
      throw new SupervisorAssignmentException('No supervisor available for this property');
    }

    this.logger.log(`Using fallback supervisor: ${supervisor.fullName} (${supervisor.id})`);
    return supervisor;
  }

  private validateStatusTransition(currentStatus: TicketStatus, newStatus: TicketStatus): void {
    const validTransitions = {
      [TicketStatus.NEW]: [TicketStatus.ASSIGNED, TicketStatus.CANCELLED],
      [TicketStatus.ASSIGNED]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
      [TicketStatus.IN_PROGRESS]: [TicketStatus.PENDING_QUOTE_APPROVAL, TicketStatus.COMPLETED, TicketStatus.CANCELLED],
      [TicketStatus.PENDING_QUOTE_APPROVAL]: [TicketStatus.QUOTE_APPROVED, TicketStatus.QUOTE_DECLINED],
      [TicketStatus.QUOTE_APPROVED]: [TicketStatus.IN_PROGRESS, TicketStatus.COMPLETED],
      [TicketStatus.QUOTE_DECLINED]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
      [TicketStatus.COMPLETED]: [], // Terminal state
      [TicketStatus.CANCELLED]: [], // Terminal state
    };

    const allowedTransitions = validTransitions[currentStatus];
    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestException(`Cannot transition from ${currentStatus} to ${newStatus}`);
    }
  }

  // Supervisor Dashboard Methods
  async getSupervisorTickets(
    supervisorId: string,
    page: number = 1,
    limit: number = 10,
    status?: TicketStatus,
    propertyId?: string
  ): Promise<SupervisorTicketListResponse> {
    this.logger.log(`Fetching supervisor tickets for supervisor ${supervisorId}`);

    // Verify supervisor exists
    const supervisor = await this.userRepository.findOne({ where: { id: supervisorId } });
    if (!supervisor) {
      throw new BadRequestException('Supervisor not found');
    }

    const skip = (page - 1) * limit;

    const queryBuilder = this.ticketRepository.createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.creator', 'creator')
      .leftJoinAndSelect('ticket.assignee', 'assignee')
      .leftJoinAndSelect('ticket.supervisor', 'supervisor')
      .leftJoinAndSelect('ticket.mediaFiles', 'mediaFiles')
      .leftJoinAndSelect('ticket.assignments', 'currentAssignment', 'currentAssignment.createdAt = (SELECT MAX(a.createdAt) FROM ticket_assignments a WHERE a.ticket_id = ticket.id)')
      .leftJoinAndSelect('currentAssignment.technician', 'technician')
      .where('ticket.supervisorId = :supervisorId', { supervisorId });

    // Apply filters
    if (status) {
      queryBuilder.andWhere('ticket.status = :status', { status });
    } else {
      // Default to NEW tickets for supervisor dashboard
      queryBuilder.andWhere('ticket.status = :status', { status: TicketStatus.NEW });
    }

    if (propertyId) {
      queryBuilder.andWhere('ticket.propertyId = :propertyId', { propertyId });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination and sorting
    queryBuilder
      .orderBy('ticket.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const tickets = await queryBuilder.getMany();

    // Transform to supervisor response format
    const ticketResponses = tickets.map(ticket => this.transformToSupervisorResponse(ticket));

    return {
      tickets: ticketResponses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getAvailableTechnicians(propertyId: string): Promise<TechnicianListResponse> {
    this.logger.log(`Fetching available technicians for property ${propertyId}`);

    // Get technicians with their current assignment counts
    const technicians = await this.userRepository.createQueryBuilder('user')
      .leftJoin(
        'ticket_assignments',
        'assignments',
        'assignments.technician_id = user.id AND assignments.status IN (:...statuses)',
        { statuses: ['PENDING', 'ACCEPTED'] }
      )
      .select([
        'user.id',
        'user.firstName',
        'user.lastName',
        'user.email',
        'COUNT(DISTINCT assignments.id) as activeAssignments'
      ])
      .where('user.role = :role', { role: 'TECHNICIAN' })
      .groupBy('user.id')
      .getRawMany();

    // Transform to technician response format
    const technicianResponses = technicians.map(tech => ({
      id: tech.id,
      firstName: tech.firstName,
      lastName: tech.lastName,
      email: tech.email,
      activeAssignments: parseInt(tech.activeAssignments) || 0,
      availability: this.getTechnicianAvailability(parseInt(tech.activeAssignments) || 0)
    }));

    return {
      technicians: technicianResponses,
      total: technicianResponses.length
    };
  }

  async assignTechnician(ticketId: string, request: AssignTechnicianRequest, supervisorId: string): Promise<AssignTechnicianResponse> {
    this.logger.log(`Assigning technician ${request.technicianId} to ticket ${ticketId}`);

    // Validate ticket exists and belongs to supervisor
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId, supervisorId },
      relations: ['supervisor']
    });

    if (!ticket) {
      throw new BadRequestException('Ticket not found or access denied');
    }

    // Validate technician exists
    const technician = await this.userRepository.findOne({
      where: { id: request.technicianId, role: UserRole.TECHNICIAN }
    });

    if (!technician) {
      throw new BadRequestException('Technician not found');
    }

    // Create assignment record
    const assignment = this.assignmentRepository.create({
      ticketId: ticketId,
      technicianId: request.technicianId,
      supervisorId: supervisorId,
      status: 'PENDING' as any,
      notes: request.notes
    });

    await this.assignmentRepository.save(assignment);

    // Update ticket status and assignee
    ticket.assigneeId = request.technicianId;
    ticket.status = TicketStatus.ASSIGNED;
    await this.ticketRepository.save(ticket);

    return {
      success: true,
      ticketId: ticketId,
      technicianId: request.technicianId,
      technicianName: `${technician.firstName} ${technician.lastName}`,
      assignedAt: new Date(),
      status: TicketStatus.ASSIGNED,
      notes: request.notes
    };
  }

  private transformToSupervisorResponse(ticket: Ticket): SupervisorTicketResponse {
    const currentAssignment = ticket.assignments?.[0];

    return {
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category,
      propertyId: ticket.propertyId,
      propertyName: ticket.propertyName,
      unitNumber: ticket.unitNumber,
      floor: ticket.floor,
      area: ticket.area,
      creatorId: ticket.creatorId,
      creatorName: `${ticket.creator?.firstName || ''} ${ticket.creator?.lastName || ''}`.trim() || 'Unknown',
      assigneeId: ticket.assigneeId,
      assigneeName: ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}` : undefined,
      supervisorId: ticket.supervisorId,
      supervisorName: `${ticket.supervisor?.firstName || ''} ${ticket.supervisor?.lastName || ''}`.trim() || 'Unknown',
      currentAssignment: currentAssignment ? {
        id: currentAssignment.id,
        technicianId: currentAssignment.technicianId,
        technicianName: `${currentAssignment.technician?.firstName || ''} ${currentAssignment.technician?.lastName || ''}`.trim() || 'Unknown',
        status: currentAssignment.status,
        notes: currentAssignment.notes,
        assignedAt: currentAssignment.createdAt
      } : undefined,
      mediaFiles: ticket.mediaFiles?.map(file => ({
        id: file.id,
        filename: file.originalFilename,
        mimeType: file.mimeType,
        fileSize: file.fileSize,
        category: file.category,
        storagePath: file.storagePath,
        createdAt: file.createdAt
      })) || [],
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt
    };
  }

  private getTechnicianAvailability(activeAssignments: number): 'AVAILABLE' | 'BUSY' | 'OFFLINE' {
    if (activeAssignments === 0) return 'AVAILABLE';
    if (activeAssignments < 5) return 'BUSY';
    return 'OFFLINE';
  }

  // Technician Dashboard Methods
  async getTechnicianTickets(technicianId: string, query: TechnicianTicketQueryDto): Promise<TechnicianTicketListResponse> {
    this.logger.log(`Getting tickets for technician ${technicianId}`);

    // Build query conditions
    const whereConditions: any = {
      assigneeId: technicianId,
    };

    if (query.status) {
      whereConditions.status = query.status;
    }

    if (query.priority) {
      whereConditions.priority = query.priority;
    }

    if (query.propertyId) {
      whereConditions.propertyId = query.propertyId;
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const offset = (page - 1) * limit;

    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder || 'DESC';

    // Get tickets with relationships
    const [tickets, total] = await this.ticketRepository.findAndCount({
      where: whereConditions,
      relations: ['creator', 'assignee', 'supervisor', 'assignments', 'mediaFiles'],
      order: {
        [sortBy]: sortOrder,
      },
      skip: offset,
      take: limit,
    });

    const transformedTickets = tickets.map(ticket => this.transformToTechnicianResponse(ticket));

    this.logger.log(`Found ${total} tickets for technician ${technicianId}`);

    return {
      tickets: transformedTickets,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async updateTicketStatus(ticketId: string, request: UpdateTicketStatusRequest, technicianId: string): Promise<TicketStatusUpdateResponse> {
    this.logger.log(`Updating ticket ${ticketId} status to ${request.status} by technician ${technicianId}`);

    // Validate ticket exists and is assigned to this technician
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId, assigneeId: technicianId },
      relations: ['creator', 'supervisor', 'assignments']
    });

    if (!ticket) {
      throw new BadRequestException('Ticket not found or access denied');
    }

    // Validate status transition
    this.validateStatusTransition(ticket.status, request.status);

    // Update ticket status
    ticket.status = request.status;

    // Add completion notes if provided
    if (request.completionNotes) {
      // Store completion notes in the latest assignment
      const currentAssignment = ticket.assignments?.find(a => a.technicianId === technicianId);
      if (currentAssignment) {
        currentAssignment.notes = request.completionNotes;
        await this.assignmentRepository.save(currentAssignment);
      }
    }

    // Handle final media files if provided
    if (request.finalMediaFiles && request.finalMediaFiles.length > 0) {
      // Create media file entities for completion photos
      const mediaFiles = request.finalMediaFiles.map(fileUrl =>
        this.mediaFileRepository.create({
          ticketId: ticketId,
          originalFilename: fileUrl.split('/').pop() || 'completion_photo',
          storagePath: fileUrl,
          mimeType: 'image/jpeg',
          fileSize: 0, // Would need to fetch actual size in real implementation
          category: MediaCategory.AFTER_PHOTO, // Using AFTER_PHOTO for completion photos
          uploadedBy: technicianId, // Required field
        })
      );

      await this.mediaFileRepository.save(mediaFiles);
    }

    await this.ticketRepository.save(ticket);

    // Send notifications if completed
    let notificationsSent: string[] = [];
    if (request.status === TicketStatus.COMPLETED) {
      notificationsSent = await this.sendCompletionNotifications(ticket);

      // TODO: Re-enable event emission when event emitter is available
      // const hasApprovedQuote = ticket.quotes && ticket.quotes.length > 0 && ticket.quotes.some(quote => quote.status === 'APPROVED');
      // this.eventEmitter.emit('ticket.completed', {
      //   ticketId: ticket.id,
      //   completedBy: technicianId,
      //   completedAt: new Date(),
      //   hasApprovedQuote
      // });
    }

    this.logger.log(`Ticket ${ticketId} status updated to ${request.status}`);

    return {
      success: true,
      ticketId: ticketId,
      newStatus: request.status,
      updatedAt: ticket.updatedAt,
      notificationsSent,
    };
  }

  async createQuote(ticketId: string, request: CreateQuoteRequest, supervisorId: string): Promise<QuoteResponse> {
    this.logger.log(`Creating quote for ticket ${ticketId} by supervisor ${supervisorId}`);

    try {
      const quote = await this.quoteService.createQuote(ticketId, request, supervisorId);

      // Send quote notification to tenant
      await this.sendQuoteNotification(ticketId, quote);

      this.logger.log(`Quote created successfully for ticket ${ticketId}`);
      return quote;
    } catch (error) {
      this.logger.error(`Failed to create quote for ticket ${ticketId}: ${error.message}`);
      throw error;
    }
  }

  async getQuote(ticketId: string, userId: string): Promise<QuoteResponse> {
    this.logger.log(`Retrieving quote for ticket ${ticketId} by user ${userId}`);

    try {
      const quote = await this.quoteService.getQuote(ticketId, userId);
      this.logger.log(`Quote retrieved successfully for ticket ${ticketId}`);
      return quote;
    } catch (error) {
      this.logger.error(`Failed to retrieve quote for ticket ${ticketId}: ${error.message}`);
      throw error;
    }
  }

  private async sendQuoteNotification(ticketId: string, quote: QuoteResponse): Promise<void> {
    try {
      const ticket = await this.ticketRepository.findOne({
        where: { id: ticketId },
        relations: ['creator'],
      });

      if (!ticket || !ticket.creatorId) {
        this.logger.warn(`Cannot send quote notification: ticket or creator not found`);
        return;
      }

      const notificationServiceUrl = this.configService.get<string>('NOTIFICATION_SERVICE_URL', 'http://localhost:3004');

      const notification = {
        userId: ticket.creatorId,
        type: 'QUOTE_CREATED',
        title: 'Quote Ready for Approval',
        message: `A quote of $${quote.totalCost} has been created for your ticket "${ticket.title}". Please review and approve.`,
        data: {
          ticketId: ticket.id,
          ticketTitle: ticket.title,
          quoteId: quote.id,
          quoteAmount: quote.totalCost,
          quoteDescription: quote.description,
          propertyName: ticket.propertyName,
        },
      };

      const response = await this.httpService
        .post(`${notificationServiceUrl}/notifications`, notification)
        .toPromise();

      if (response?.data?.success) {
        this.logger.log(`Quote notification sent successfully for ticket ${ticketId}`);
      } else {
        this.logger.warn(`Failed to send quote notification for ticket ${ticketId}`);
      }
    } catch (error) {
      this.logger.error(`Error sending quote notification: ${error.message}`);
    }
  }

  private transformToTechnicianResponse(ticket: Ticket): any {
    const currentAssignment = ticket.assignments?.find(a => a.technicianId === ticket.assigneeId);

    return {
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category,
      creator: {
        id: ticket.creator?.id || ticket.creatorId,
        name: `${ticket.creator?.firstName || ''} ${ticket.creator?.lastName || ''}`.trim() || 'Unknown',
        email: ticket.creator?.email || '',
      },
      property: {
        id: ticket.propertyId,
        name: ticket.propertyName,
        unitNumber: ticket.unitNumber,
        floor: ticket.floor,
        area: ticket.area,
      },
      supervisor: {
        id: ticket.supervisor?.id || ticket.supervisorId,
        name: `${ticket.supervisor?.firstName || ''} ${ticket.supervisor?.lastName || ''}`.trim() || 'Unknown',
        email: ticket.supervisor?.email || '',
      },
      assignment: currentAssignment ? {
        id: currentAssignment.id,
        assignedAt: currentAssignment.createdAt,
        status: currentAssignment.status,
        notes: currentAssignment.notes,
      } : undefined,
      mediaFilesCount: ticket.mediaFiles?.length || 0,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private async sendCompletionNotifications(ticket: Ticket): Promise<string[]> {
    const notificationIds: string[] = [];

    try {
      const notificationServiceUrl = this.configService.get<string>('NOTIFICATION_SERVICE_URL', 'http://localhost:3004');

      // Notify tenant (creator)
      if (ticket.creatorId) {
        const tenantNotification = {
          userId: ticket.creatorId,
          type: 'TICKET_COMPLETED',
          title: 'Ticket Completed',
          message: `Your ticket "${ticket.title}" has been completed by the technician.`,
          data: {
            ticketId: ticket.id,
            ticketTitle: ticket.title,
            propertyName: ticket.propertyName,
            completedAt: new Date().toISOString(),
          },
        };

        const tenantResponse = await this.httpService
          .post(`${notificationServiceUrl}/notifications`, tenantNotification)
          .toPromise();

        if (tenantResponse?.data?.success) {
          notificationIds.push(tenantResponse.data.notificationId);
        }
      }

      // Notify supervisor
      if (ticket.supervisorId) {
        const supervisorNotification = {
          userId: ticket.supervisorId,
          type: 'TICKET_COMPLETED',
          title: 'Ticket Completed',
          message: `Ticket "${ticket.title}" assigned to your team has been completed.`,
          data: {
            ticketId: ticket.id,
            ticketTitle: ticket.title,
            propertyName: ticket.propertyName,
            technicianId: ticket.assigneeId,
            completedAt: new Date().toISOString(),
          },
        };

        const supervisorResponse = await this.httpService
          .post(`${notificationServiceUrl}/notifications`, supervisorNotification)
          .toPromise();

        if (supervisorResponse?.data?.success) {
          notificationIds.push(supervisorResponse.data.notificationId);
        }
      }

      this.logger.log(`Sent ${notificationIds.length} completion notifications for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send completion notifications: ${error.message}`);
    }

    return notificationIds;
  }

  async associateMediaFilesWithTicket(
    ticketId: string,
    mediaFileIds: string[],
    userId: string,
  ): Promise<void> {
    this.logger.log(`Associating ${mediaFileIds.length} media files with ticket ${ticketId}`);

    // Validate that all media files exist and belong to the user
    const mediaFiles = await this.mediaFileRepository
      .createQueryBuilder('mediaFile')
      .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
      .andWhere('mediaFile.uploadedBy = :userId', { userId })
      .getMany();

    if (mediaFiles.length !== mediaFileIds.length) {
      const foundIds = mediaFiles.map(f => f.id);
      const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
      throw new TicketValidationException([
        {
          field: 'mediaFileIds',
          message: `Some media files not found or access denied: ${missingIds.join(', ')}`,
          code: 'INVALID_MEDIA_FILES',
        },
      ]);
    }

    // Update media files with ticket ID
    for (const mediaFile of mediaFiles) {
      mediaFile.ticketId = ticketId;
    }

    await this.mediaFileRepository.save(mediaFiles);
    this.logger.log(`Successfully associated ${mediaFiles.length} media files with ticket ${ticketId}`);
  }

  async addMediaFilesToTicket(
    ticketId: string,
    mediaFileIds: string[],
    userId: string,
  ): Promise<Ticket> {
    this.logger.log(`Adding ${mediaFileIds.length} media files to ticket ${ticketId}`);

    // Verify ticket exists and user has access
    const ticket = await this.findOne(ticketId, userId);

    // Associate media files with ticket
    await this.associateMediaFilesWithTicket(ticketId, mediaFileIds, userId);

    // Return updated ticket with media files
    return this.findOne(ticketId, userId);
  }

  async removeMediaFileFromTicket(
    ticketId: string,
    mediaFileId: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(`Removing media file ${mediaFileId} from ticket ${ticketId}`);

    // Verify ticket exists and user has access
    const ticket = await this.findOne(ticketId, userId);

    // Find and validate media file
    const mediaFile = await this.mediaFileRepository.findOne({
      where: { id: mediaFileId, ticketId, uploadedBy: userId },
    });

    if (!mediaFile) {
      throw new TicketValidationException([
        {
          field: 'mediaFileId',
          message: 'Media file not found or access denied',
          code: 'INVALID_MEDIA_FILE',
        },
      ]);
    }

    // Remove ticket association
    mediaFile.ticketId = null;
    await this.mediaFileRepository.save(mediaFile);

    this.logger.log(`Successfully removed media file ${mediaFileId} from ticket ${ticketId}`);
  }

  async getTicketVideoFiles(ticketId: string, userId?: string): Promise<MediaFile[]> {
    this.logger.log(`Getting video files for ticket ${ticketId}`);

    // Verify ticket access if userId provided
    if (userId) {
      await this.findOne(ticketId, userId);
    }

    const videoFiles = await this.mediaFileRepository
      .createQueryBuilder('mediaFile')
      .where('mediaFile.ticketId = :ticketId', { ticketId })
      .andWhere('mediaFile.mimeType LIKE :videoType', { videoType: 'video/%' })
      .orderBy('mediaFile.createdAt', 'ASC')
      .getMany();

    this.logger.log(`Found ${videoFiles.length} video files for ticket ${ticketId}`);

    return videoFiles;
  }

  async validateVideoFilesForTicket(
    mediaFileIds: string[],
    userId: string,
  ): Promise<{ isValid: boolean; errors: string[]; videoFiles: MediaFile[] }> {
    const errors: string[] = [];
    const videoFiles: MediaFile[] = [];

    // Validate media files exist and belong to user
    const mediaFiles = await this.mediaFileRepository
      .createQueryBuilder('mediaFile')
      .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
      .andWhere('mediaFile.uploadedBy = :userId', { userId })
      .getMany();

    // Check for missing files
    if (mediaFiles.length !== mediaFileIds.length) {
      const foundIds = mediaFiles.map(f => f.id);
      const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
      errors.push(`Some media files not found or access denied: ${missingIds.join(', ')}`);
    }

    // Validate video files specifically
    for (const mediaFile of mediaFiles) {
      if (!mediaFile.mimeType.startsWith('video/')) {
        errors.push(`File ${mediaFile.originalFilename} is not a video file`);
      } else {
        videoFiles.push(mediaFile);
      }
    }

    // Check maximum video files per ticket
    const maxVideoFiles = 5; // Configurable limit
    if (videoFiles.length > maxVideoFiles) {
      errors.push(`Maximum ${maxVideoFiles} video files allowed per ticket`);
    }

    // Check total video size
    const totalVideoSize = videoFiles.reduce((sum, file) => sum + file.fileSize, 0);
    const maxTotalVideoSize = 200 * 1024 * 1024; // 200MB total
    if (totalVideoSize > maxTotalVideoSize) {
      errors.push(`Total video size exceeds ${Math.round(maxTotalVideoSize / 1024 / 1024)}MB limit`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      videoFiles,
    };
  }

  // Before/After Media Management Methods
  async getBeforeMediaForTicket(ticketId: string, userId?: string): Promise<MediaFile[]> {
    this.logger.log(`Getting before media for ticket ${ticketId}`);

    // Verify ticket access if userId provided
    if (userId) {
      await this.findOne(ticketId, userId);
    }

    const beforeMedia = await this.mediaFileRepository
      .createQueryBuilder('mediaFile')
      .where('mediaFile.ticketId = :ticketId', { ticketId })
      .andWhere('mediaFile.category IN (:...categories)', {
        categories: ['BEFORE_PHOTO', 'BEFORE_VIDEO']
      })
      .orderBy('mediaFile.createdAt', 'ASC')
      .getMany();

    this.logger.log(`Found ${beforeMedia.length} before media files for ticket ${ticketId}`);

    return beforeMedia;
  }

  async getAfterMediaForTicket(ticketId: string, userId?: string): Promise<MediaFile[]> {
    this.logger.log(`Getting after media for ticket ${ticketId}`);

    // Verify ticket access if userId provided
    if (userId) {
      await this.findOne(ticketId, userId);
    }

    const afterMedia = await this.mediaFileRepository
      .createQueryBuilder('mediaFile')
      .where('mediaFile.ticketId = :ticketId', { ticketId })
      .andWhere('mediaFile.category IN (:...categories)', {
        categories: ['AFTER_PHOTO', 'AFTER_VIDEO']
      })
      .orderBy('mediaFile.createdAt', 'ASC')
      .getMany();

    this.logger.log(`Found ${afterMedia.length} after media files for ticket ${ticketId}`);

    return afterMedia;
  }

  async validateBeforeAfterMediaAccess(
    ticketId: string,
    userId: string,
    mediaType: 'before' | 'after'
  ): Promise<{ hasAccess: boolean; ticket?: Ticket; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Get ticket with access validation
      const ticket = await this.findOne(ticketId, userId);

      // For technicians, check if they're assigned to the ticket
      if (ticket.assigneeId !== userId) {
        errors.push('Only assigned technicians can upload before/after media');
        return { hasAccess: false, errors };
      }

      // Check ticket status - only allow before/after media for in-progress or completed tickets
      const allowedStatuses = [TicketStatus.IN_PROGRESS, TicketStatus.COMPLETED];
      if (!allowedStatuses.includes(ticket.status)) {
        errors.push(`Before/after media can only be uploaded for tickets with status: ${allowedStatuses.join(', ')}`);
        return { hasAccess: false, errors };
      }

      // For "after" media, check if there's corresponding "before" media
      if (mediaType === 'after') {
        const beforeMediaCount = await this.mediaFileRepository.count({
          where: {
            ticketId,
            category: ['BEFORE_PHOTO', 'BEFORE_VIDEO'] as any
          }
        });

        if (beforeMediaCount === 0) {
          errors.push('Before media must be uploaded before after media');
          return { hasAccess: false, errors };
        }
      }

      return { hasAccess: true, ticket, errors };
    } catch (error) {
      errors.push(error.message || 'Access validation failed');
      return { hasAccess: false, errors };
    }
  }

  async associateBeforeAfterMedia(
    ticketId: string,
    mediaFileIds: string[],
    userId: string,
    mediaType: 'before' | 'after'
  ): Promise<{ success: boolean; mediaFiles: MediaFile[]; errors: string[] }> {
    const errors: string[] = [];
    const mediaFiles: MediaFile[] = [];

    try {
      // Validate access
      const accessValidation = await this.validateBeforeAfterMediaAccess(ticketId, userId, mediaType);
      if (!accessValidation.hasAccess) {
        return { success: false, mediaFiles, errors: accessValidation.errors };
      }

      // Validate media files exist and belong to user
      const files = await this.mediaFileRepository
        .createQueryBuilder('mediaFile')
        .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
        .andWhere('mediaFile.uploadedBy = :userId', { userId })
        .getMany();

      // Check for missing files
      if (files.length !== mediaFileIds.length) {
        const foundIds = files.map(f => f.id);
        const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
        errors.push(`Some media files not found or access denied: ${missingIds.join(', ')}`);
        return { success: false, mediaFiles, errors };
      }

      // Validate and categorize files
      const allowedCategories = mediaType === 'before'
        ? ['BEFORE_PHOTO', 'BEFORE_VIDEO']
        : ['AFTER_PHOTO', 'AFTER_VIDEO'];

      for (const file of files) {
        if (!allowedCategories.includes(file.category as any)) {
          errors.push(`File ${file.originalFilename} is not valid ${mediaType} media`);
        } else {
          mediaFiles.push(file);
        }
      }

      if (errors.length > 0) {
        return { success: false, mediaFiles, errors };
      }

      // Associate media files with ticket
      for (const mediaFile of mediaFiles) {
        mediaFile.ticketId = ticketId;
      }

      await this.mediaFileRepository.save(mediaFiles);

      this.logger.log(`Successfully associated ${mediaFiles.length} ${mediaType} media files with ticket ${ticketId}`);
      return { success: true, mediaFiles, errors };

    } catch (error) {
      this.logger.error(`Failed to associate ${mediaType} media: ${error.message}`);
      errors.push(`Failed to associate media: ${error.message}`);
      return { success: false, mediaFiles, errors };
    }
  }

  async getBeforeAfterMediaSummary(ticketId: string, userId?: string): Promise<{
    beforeCount: number;
    afterCount: number;
    beforeFiles: MediaFile[];
    afterFiles: MediaFile[];
    hasCompleteBeforeAfter: boolean;
  }> {
    this.logger.log(`Getting before/after media summary for ticket ${ticketId}`);

    // Verify ticket access if userId provided
    if (userId) {
      await this.findOne(ticketId, userId);
    }

    const [beforeFiles, afterFiles] = await Promise.all([
      this.getBeforeMediaForTicket(ticketId),
      this.getAfterMediaForTicket(ticketId)
    ]);

    const hasCompleteBeforeAfter = beforeFiles.length > 0 && afterFiles.length > 0;

    return {
      beforeCount: beforeFiles.length,
      afterCount: afterFiles.length,
      beforeFiles,
      afterFiles,
      hasCompleteBeforeAfter
    };
  }

  async updateBeforeAfterMediaMetadata(
    ticketId: string,
    mediaFileId: string,
    metadata: any,
    userId: string
  ): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Validate access
      await this.findOne(ticketId, userId);

      // Find media file
      const mediaFile = await this.mediaFileRepository.findOne({
        where: {
          id: mediaFileId,
          ticketId,
          uploadedBy: userId
        }
      });

      if (!mediaFile) {
        errors.push('Media file not found or access denied');
        return { success: false, errors };
      }

      // Validate it's before/after media
      const validCategories = ['BEFORE_PHOTO', 'BEFORE_VIDEO', 'AFTER_PHOTO', 'AFTER_VIDEO'];
      if (!validCategories.includes(mediaFile.category)) {
        errors.push('Only before/after media metadata can be updated');
        return { success: false, errors };
      }

      // Update metadata
      mediaFile.metadata = {
        ...mediaFile.metadata,
        ...metadata,
        updatedAt: new Date().toISOString()
      };

      await this.mediaFileRepository.save(mediaFile);

      this.logger.log(`Updated metadata for ${mediaFile.category} ${mediaFileId}`);
      return { success: true, errors };

    } catch (error) {
      this.logger.error(`Failed to update media metadata: ${error.message}`);
      errors.push(`Failed to update metadata: ${error.message}`);
      return { success: false, errors };
    }
  }
}