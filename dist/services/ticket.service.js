"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var TicketService_1;
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const media_file_entity_1 = require("../entities/media-file.entity");
const user_entity_1 = require("../entities/user.entity");
const assignment_entity_1 = require("../entities/assignment.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const quote_service_1 = require("./quote.service");
const uuid_1 = require("uuid");
const config_1 = require("@nestjs/config");
const ticket_exception_1 = require("../exceptions/ticket.exception");
let TicketService = TicketService_1 = class TicketService {
    constructor(ticketRepository, userRepository, mediaFileRepository, assignmentRepository, quoteService, httpService, configService, eventEmitter) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.mediaFileRepository = mediaFileRepository;
        this.assignmentRepository = assignmentRepository;
        this.quoteService = quoteService;
        this.httpService = httpService;
        this.configService = configService;
        this.eventEmitter = eventEmitter;
        this.logger = new common_1.Logger(TicketService_1.name);
    }
    async create(createTicketDto, creatorId) {
        this.logger.log(`Creating ticket for user ${creatorId}`);
        const creator = await this.userRepository.findOne({ where: { id: creatorId } });
        if (!creator) {
            throw new ticket_exception_1.TicketValidationException([
                { field: 'creatorId', message: 'Creator user not found', code: 'INVALID_USER_ID' },
            ]);
        }
        const supervisor = await this.findSupervisorForProperty(createTicketDto.location.propertyId);
        const ticket = this.ticketRepository.create({
            id: (0, uuid_1.v4)(),
            title: createTicketDto.title,
            description: createTicketDto.description,
            priority: createTicketDto.priority || ticket_entity_2.TicketPriority.MEDIUM,
            category: createTicketDto.category,
            creatorId: creatorId,
            supervisorId: supervisor.id,
            propertyId: createTicketDto.location.propertyId,
            propertyName: createTicketDto.location.propertyName,
            unitNumber: createTicketDto.location.unitNumber,
            floor: createTicketDto.location.floor,
            area: createTicketDto.location.area,
            status: ticket_entity_2.TicketStatus.NEW,
        });
        const savedTicket = await this.ticketRepository.save(ticket);
        this.logger.log(`Ticket created successfully with ID ${savedTicket.id}`);
        if (createTicketDto.mediaFileIds && createTicketDto.mediaFileIds.length > 0) {
            await this.associateMediaFilesWithTicket(savedTicket.id, createTicketDto.mediaFileIds, creatorId);
        }
        return savedTicket;
    }
    async findAll(query, userId) {
        this.logger.log(`Finding tickets with query: ${JSON.stringify(query)}`);
        const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'DESC', ...filters } = query;
        const skip = (page - 1) * limit;
        const queryBuilder = this.ticketRepository.createQueryBuilder('ticket')
            .leftJoinAndSelect('ticket.creator', 'creator')
            .leftJoinAndSelect('ticket.assignee', 'assignee')
            .leftJoinAndSelect('ticket.supervisor', 'supervisor')
            .leftJoinAndSelect('ticket.mediaFiles', 'mediaFiles');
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
            queryBuilder.andWhere('(ticket.creatorId = :userId OR ticket.assigneeId = :userId OR ticket.supervisorId = :userId)', { userId });
        }
        const sortField = sortBy === 'createdAt' ? 'ticket.createdAt' : `ticket.${sortBy}`;
        queryBuilder.orderBy(sortField, sortOrder);
        const total = await queryBuilder.getCount();
        queryBuilder.skip(skip).take(limit);
        const tickets = await queryBuilder.getMany();
        return { tickets, total };
    }
    async findOne(id, userId) {
        this.logger.log(`Finding ticket with ID ${id}`);
        const queryBuilder = this.ticketRepository.createQueryBuilder('ticket')
            .leftJoinAndSelect('ticket.creator', 'creator')
            .leftJoinAndSelect('ticket.assignee', 'assignee')
            .leftJoinAndSelect('ticket.supervisor', 'supervisor')
            .leftJoinAndSelect('ticket.mediaFiles', 'mediaFiles')
            .where('ticket.id = :id', { id });
        const ticket = await queryBuilder.getOne();
        if (!ticket) {
            throw new common_1.NotFoundException(`Ticket with ID ${id} not found`);
        }
        if (userId && ticket.creatorId !== userId && ticket.assigneeId !== userId && ticket.supervisorId !== userId) {
            throw new common_1.BadRequestException('Access denied to this ticket');
        }
        return ticket;
    }
    async update(id, updateTicketDto, userId) {
        this.logger.log(`Updating ticket with ID ${id}`);
        const ticket = await this.findOne(id, userId);
        if (updateTicketDto.status && updateTicketDto.status !== ticket.status) {
            this.validateStatusTransition(ticket.status, updateTicketDto.status);
        }
        Object.assign(ticket, updateTicketDto);
        const updatedTicket = await this.ticketRepository.save(ticket);
        this.logger.log(`Ticket updated successfully`);
        return updatedTicket;
    }
    async remove(id, userId) {
        this.logger.log(`Deleting ticket with ID ${id}`);
        const ticket = await this.findOne(id, userId);
        if (ticket.status !== ticket_entity_2.TicketStatus.NEW) {
            throw new common_1.BadRequestException('Only tickets with NEW status can be deleted');
        }
        await this.ticketRepository.remove(ticket);
        this.logger.log(`Ticket deleted successfully`);
    }
    async assignTicket(id, assigneeId, userId) {
        this.logger.log(`Assigning ticket ${id} to user ${assigneeId}`);
        const ticket = await this.findOne(id, userId);
        const assignee = await this.userRepository.findOne({ where: { id: assigneeId } });
        if (!assignee) {
            throw new ticket_exception_1.TicketValidationException([
                { field: 'assigneeId', message: 'Assignee user not found', code: 'INVALID_ASSIGNEE_ID' },
            ]);
        }
        ticket.assigneeId = assigneeId;
        ticket.status = ticket_entity_2.TicketStatus.ASSIGNED;
        const updatedTicket = await this.ticketRepository.save(ticket);
        this.logger.log(`Ticket assigned successfully`);
        return updatedTicket;
    }
    async generateCompletionOtp(id, userId) {
        this.logger.log(`Generating completion OTP for ticket ${id}`);
        const ticket = await this.findOne(id, userId);
        if (ticket.status !== ticket_entity_2.TicketStatus.IN_PROGRESS) {
            throw new common_1.BadRequestException('OTP can only be generated for tickets in progress');
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        ticket.completionOtp = otp;
        await this.ticketRepository.save(ticket);
        this.logger.log(`Completion OTP generated successfully`);
        return { otp };
    }
    async verifyCompletionOtp(id, otp) {
        this.logger.log(`Verifying completion OTP for ticket ${id}`);
        const ticket = await this.findOne(id);
        if (!ticket.completionOtp || ticket.completionOtp !== otp) {
            throw new common_1.BadRequestException('Invalid OTP');
        }
        ticket.completionOtp = null;
        ticket.status = ticket_entity_2.TicketStatus.COMPLETED;
        await this.ticketRepository.save(ticket);
        this.logger.log(`OTP verified successfully, ticket completed`);
        return true;
    }
    async findSupervisorForProperty(propertyId) {
        try {
            const userServiceUrl = this.configService.get('USER_SERVICE_URL', 'http://localhost:3001');
            const response = await this.httpService
                .get(`${userServiceUrl}/properties/${propertyId}/supervisor`)
                .toPromise();
            if (response && response.data && response.data.success) {
                const supervisorData = response.data.data;
                return {
                    id: supervisorData.id,
                    email: supervisorData.email,
                    fullName: supervisorData.fullName,
                    role: supervisorData.role,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };
            }
        }
        catch (error) {
            this.logger.warn(`Failed to fetch supervisor from User Service: ${error.message}. Falling back to local database.`);
        }
        const supervisor = await this.userRepository.findOne({
            where: { role: 'SUPERVISOR' },
            order: { createdAt: 'ASC' }
        });
        if (!supervisor) {
            throw new ticket_exception_1.SupervisorAssignmentException('No supervisor available for this property');
        }
        this.logger.log(`Using fallback supervisor: ${supervisor.fullName} (${supervisor.id})`);
        return supervisor;
    }
    validateStatusTransition(currentStatus, newStatus) {
        const validTransitions = {
            [ticket_entity_2.TicketStatus.NEW]: [ticket_entity_2.TicketStatus.ASSIGNED, ticket_entity_2.TicketStatus.CANCELLED],
            [ticket_entity_2.TicketStatus.ASSIGNED]: [ticket_entity_2.TicketStatus.IN_PROGRESS, ticket_entity_2.TicketStatus.CANCELLED],
            [ticket_entity_2.TicketStatus.IN_PROGRESS]: [ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL, ticket_entity_2.TicketStatus.COMPLETED, ticket_entity_2.TicketStatus.CANCELLED],
            [ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL]: [ticket_entity_2.TicketStatus.QUOTE_APPROVED, ticket_entity_2.TicketStatus.QUOTE_DECLINED],
            [ticket_entity_2.TicketStatus.QUOTE_APPROVED]: [ticket_entity_2.TicketStatus.IN_PROGRESS, ticket_entity_2.TicketStatus.COMPLETED],
            [ticket_entity_2.TicketStatus.QUOTE_DECLINED]: [ticket_entity_2.TicketStatus.IN_PROGRESS, ticket_entity_2.TicketStatus.CANCELLED],
            [ticket_entity_2.TicketStatus.COMPLETED]: [],
            [ticket_entity_2.TicketStatus.CANCELLED]: [],
        };
        const allowedTransitions = validTransitions[currentStatus];
        if (!allowedTransitions.includes(newStatus)) {
            throw new common_1.BadRequestException(`Cannot transition from ${currentStatus} to ${newStatus}`);
        }
    }
    async getSupervisorTickets(supervisorId, page = 1, limit = 10, status, propertyId) {
        this.logger.log(`Fetching supervisor tickets for supervisor ${supervisorId}`);
        const supervisor = await this.userRepository.findOne({ where: { id: supervisorId } });
        if (!supervisor) {
            throw new common_1.BadRequestException('Supervisor not found');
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
        if (status) {
            queryBuilder.andWhere('ticket.status = :status', { status });
        }
        else {
            queryBuilder.andWhere('ticket.status = :status', { status: ticket_entity_2.TicketStatus.NEW });
        }
        if (propertyId) {
            queryBuilder.andWhere('ticket.propertyId = :propertyId', { propertyId });
        }
        const total = await queryBuilder.getCount();
        queryBuilder
            .orderBy('ticket.createdAt', 'DESC')
            .skip(skip)
            .take(limit);
        const tickets = await queryBuilder.getMany();
        const ticketResponses = tickets.map(ticket => this.transformToSupervisorResponse(ticket));
        return {
            tickets: ticketResponses,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    }
    async getAvailableTechnicians(propertyId) {
        this.logger.log(`Fetching available technicians for property ${propertyId}`);
        const technicians = await this.userRepository.createQueryBuilder('user')
            .leftJoin('ticket_assignments', 'assignments', 'assignments.technician_id = user.id AND assignments.status IN (:...statuses)', { statuses: ['PENDING', 'ACCEPTED'] })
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
    async assignTechnician(ticketId, request, supervisorId) {
        this.logger.log(`Assigning technician ${request.technicianId} to ticket ${ticketId}`);
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId, supervisorId },
            relations: ['supervisor']
        });
        if (!ticket) {
            throw new common_1.BadRequestException('Ticket not found or access denied');
        }
        const technician = await this.userRepository.findOne({
            where: { id: request.technicianId, role: 'TECHNICIAN' }
        });
        if (!technician) {
            throw new common_1.BadRequestException('Technician not found');
        }
        const assignment = this.assignmentRepository.create({
            ticketId: ticketId,
            technicianId: request.technicianId,
            supervisorId: supervisorId,
            status: 'PENDING',
            notes: request.notes
        });
        await this.assignmentRepository.save(assignment);
        ticket.assigneeId = request.technicianId;
        ticket.status = ticket_entity_2.TicketStatus.ASSIGNED;
        await this.ticketRepository.save(ticket);
        return {
            success: true,
            ticketId: ticketId,
            technicianId: request.technicianId,
            technicianName: `${technician.firstName} ${technician.lastName}`,
            assignedAt: new Date(),
            status: ticket_entity_2.TicketStatus.ASSIGNED,
            notes: request.notes
        };
    }
    transformToSupervisorResponse(ticket) {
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
    getTechnicianAvailability(activeAssignments) {
        if (activeAssignments === 0)
            return 'AVAILABLE';
        if (activeAssignments < 5)
            return 'BUSY';
        return 'OFFLINE';
    }
    async getTechnicianTickets(technicianId, query) {
        this.logger.log(`Getting tickets for technician ${technicianId}`);
        const whereConditions = {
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
    async updateTicketStatus(ticketId, request, technicianId) {
        this.logger.log(`Updating ticket ${ticketId} status to ${request.status} by technician ${technicianId}`);
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId, assigneeId: technicianId },
            relations: ['creator', 'supervisor', 'assignments']
        });
        if (!ticket) {
            throw new common_1.BadRequestException('Ticket not found or access denied');
        }
        this.validateStatusTransition(ticket.status, request.status);
        ticket.status = request.status;
        if (request.completionNotes) {
            const currentAssignment = ticket.assignments?.find(a => a.technicianId === technicianId);
            if (currentAssignment) {
                currentAssignment.notes = request.completionNotes;
                await this.assignmentRepository.save(currentAssignment);
            }
        }
        if (request.finalMediaFiles && request.finalMediaFiles.length > 0) {
            const mediaFiles = request.finalMediaFiles.map(fileUrl => this.mediaFileRepository.create({
                ticketId: ticketId,
                originalFilename: fileUrl.split('/').pop() || 'completion_photo',
                storagePath: fileUrl,
                mimeType: 'image/jpeg',
                fileSize: 0,
                category: 'COMPLETION_PHOTO',
            }));
            await this.mediaFileRepository.save(mediaFiles);
        }
        await this.ticketRepository.save(ticket);
        let notificationsSent = [];
        if (request.status === ticket_entity_2.TicketStatus.COMPLETED) {
            notificationsSent = await this.sendCompletionNotifications(ticket);
            const hasApprovedQuote = ticket.quote && ticket.quote.status === 'APPROVED';
            this.eventEmitter.emit('ticket.completed', {
                ticketId: ticket.id,
                completedBy: technicianId,
                completedAt: new Date(),
                hasApprovedQuote
            });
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
    async createQuote(ticketId, request, supervisorId) {
        this.logger.log(`Creating quote for ticket ${ticketId} by supervisor ${supervisorId}`);
        try {
            const quote = await this.quoteService.createQuote(ticketId, request, supervisorId);
            await this.sendQuoteNotification(ticketId, quote);
            this.logger.log(`Quote created successfully for ticket ${ticketId}`);
            return quote;
        }
        catch (error) {
            this.logger.error(`Failed to create quote for ticket ${ticketId}: ${error.message}`);
            throw error;
        }
    }
    async getQuote(ticketId, userId) {
        this.logger.log(`Retrieving quote for ticket ${ticketId} by user ${userId}`);
        try {
            const quote = await this.quoteService.getQuote(ticketId, userId);
            this.logger.log(`Quote retrieved successfully for ticket ${ticketId}`);
            return quote;
        }
        catch (error) {
            this.logger.error(`Failed to retrieve quote for ticket ${ticketId}: ${error.message}`);
            throw error;
        }
    }
    async sendQuoteNotification(ticketId, quote) {
        try {
            const ticket = await this.ticketRepository.findOne({
                where: { id: ticketId },
                relations: ['creator'],
            });
            if (!ticket || !ticket.creatorId) {
                this.logger.warn(`Cannot send quote notification: ticket or creator not found`);
                return;
            }
            const notificationServiceUrl = this.configService.get('NOTIFICATION_SERVICE_URL', 'http://localhost:3004');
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
            }
            else {
                this.logger.warn(`Failed to send quote notification for ticket ${ticketId}`);
            }
        }
        catch (error) {
            this.logger.error(`Error sending quote notification: ${error.message}`);
        }
    }
    transformToTechnicianResponse(ticket) {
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
    async sendCompletionNotifications(ticket) {
        const notificationIds = [];
        try {
            const notificationServiceUrl = this.configService.get('NOTIFICATION_SERVICE_URL', 'http://localhost:3004');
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
        }
        catch (error) {
            this.logger.error(`Failed to send completion notifications: ${error.message}`);
        }
        return notificationIds;
    }
    async associateMediaFilesWithTicket(ticketId, mediaFileIds, userId) {
        this.logger.log(`Associating ${mediaFileIds.length} media files with ticket ${ticketId}`);
        const mediaFiles = await this.mediaFileRepository
            .createQueryBuilder('mediaFile')
            .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
            .andWhere('mediaFile.uploadedBy = :userId', { userId })
            .getMany();
        if (mediaFiles.length !== mediaFileIds.length) {
            const foundIds = mediaFiles.map(f => f.id);
            const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
            throw new ticket_exception_1.TicketValidationException([
                {
                    field: 'mediaFileIds',
                    message: `Some media files not found or access denied: ${missingIds.join(', ')}`,
                    code: 'INVALID_MEDIA_FILES',
                },
            ]);
        }
        for (const mediaFile of mediaFiles) {
            mediaFile.ticketId = ticketId;
        }
        await this.mediaFileRepository.save(mediaFiles);
        this.logger.log(`Successfully associated ${mediaFiles.length} media files with ticket ${ticketId}`);
    }
    async addMediaFilesToTicket(ticketId, mediaFileIds, userId) {
        this.logger.log(`Adding ${mediaFileIds.length} media files to ticket ${ticketId}`);
        const ticket = await this.findOne(ticketId, userId);
        await this.associateMediaFilesWithTicket(ticketId, mediaFileIds, userId);
        return this.findOne(ticketId, userId);
    }
    async removeMediaFileFromTicket(ticketId, mediaFileId, userId) {
        this.logger.log(`Removing media file ${mediaFileId} from ticket ${ticketId}`);
        const ticket = await this.findOne(ticketId, userId);
        const mediaFile = await this.mediaFileRepository.findOne({
            where: { id: mediaFileId, ticketId, uploadedBy: userId },
        });
        if (!mediaFile) {
            throw new ticket_exception_1.TicketValidationException([
                {
                    field: 'mediaFileId',
                    message: 'Media file not found or access denied',
                    code: 'INVALID_MEDIA_FILE',
                },
            ]);
        }
        mediaFile.ticketId = null;
        await this.mediaFileRepository.save(mediaFile);
        this.logger.log(`Successfully removed media file ${mediaFileId} from ticket ${ticketId}`);
    }
    async getTicketVideoFiles(ticketId, userId) {
        this.logger.log(`Getting video files for ticket ${ticketId}`);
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
    async validateVideoFilesForTicket(mediaFileIds, userId) {
        const errors = [];
        const videoFiles = [];
        const mediaFiles = await this.mediaFileRepository
            .createQueryBuilder('mediaFile')
            .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
            .andWhere('mediaFile.uploadedBy = :userId', { userId })
            .getMany();
        if (mediaFiles.length !== mediaFileIds.length) {
            const foundIds = mediaFiles.map(f => f.id);
            const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
            errors.push(`Some media files not found or access denied: ${missingIds.join(', ')}`);
        }
        for (const mediaFile of mediaFiles) {
            if (!mediaFile.mimeType.startsWith('video/')) {
                errors.push(`File ${mediaFile.originalFilename} is not a video file`);
            }
            else {
                videoFiles.push(mediaFile);
            }
        }
        const maxVideoFiles = 5;
        if (videoFiles.length > maxVideoFiles) {
            errors.push(`Maximum ${maxVideoFiles} video files allowed per ticket`);
        }
        const totalVideoSize = videoFiles.reduce((sum, file) => sum + file.fileSize, 0);
        const maxTotalVideoSize = 200 * 1024 * 1024;
        if (totalVideoSize > maxTotalVideoSize) {
            errors.push(`Total video size exceeds ${Math.round(maxTotalVideoSize / 1024 / 1024)}MB limit`);
        }
        return {
            isValid: errors.length === 0,
            errors,
            videoFiles,
        };
    }
    async getBeforeMediaForTicket(ticketId, userId) {
        this.logger.log(`Getting before media for ticket ${ticketId}`);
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
    async getAfterMediaForTicket(ticketId, userId) {
        this.logger.log(`Getting after media for ticket ${ticketId}`);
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
    async validateBeforeAfterMediaAccess(ticketId, userId, mediaType) {
        const errors = [];
        try {
            const ticket = await this.findOne(ticketId, userId);
            if (ticket.assigneeId !== userId) {
                errors.push('Only assigned technicians can upload before/after media');
                return { hasAccess: false, errors };
            }
            const allowedStatuses = [ticket_entity_2.TicketStatus.IN_PROGRESS, ticket_entity_2.TicketStatus.COMPLETED];
            if (!allowedStatuses.includes(ticket.status)) {
                errors.push(`Before/after media can only be uploaded for tickets with status: ${allowedStatuses.join(', ')}`);
                return { hasAccess: false, errors };
            }
            if (mediaType === 'after') {
                const beforeMediaCount = await this.mediaFileRepository.count({
                    where: {
                        ticketId,
                        category: ['BEFORE_PHOTO', 'BEFORE_VIDEO']
                    }
                });
                if (beforeMediaCount === 0) {
                    errors.push('Before media must be uploaded before after media');
                    return { hasAccess: false, errors };
                }
            }
            return { hasAccess: true, ticket, errors };
        }
        catch (error) {
            errors.push(error.message || 'Access validation failed');
            return { hasAccess: false, errors };
        }
    }
    async associateBeforeAfterMedia(ticketId, mediaFileIds, userId, mediaType) {
        const errors = [];
        const mediaFiles = [];
        try {
            const accessValidation = await this.validateBeforeAfterMediaAccess(ticketId, userId, mediaType);
            if (!accessValidation.hasAccess) {
                return { success: false, mediaFiles, errors: accessValidation.errors };
            }
            const files = await this.mediaFileRepository
                .createQueryBuilder('mediaFile')
                .where('mediaFile.id IN (:...mediaFileIds)', { mediaFileIds })
                .andWhere('mediaFile.uploadedBy = :userId', { userId })
                .getMany();
            if (files.length !== mediaFileIds.length) {
                const foundIds = files.map(f => f.id);
                const missingIds = mediaFileIds.filter(id => !foundIds.includes(id));
                errors.push(`Some media files not found or access denied: ${missingIds.join(', ')}`);
                return { success: false, mediaFiles, errors };
            }
            const allowedCategories = mediaType === 'before'
                ? ['BEFORE_PHOTO', 'BEFORE_VIDEO']
                : ['AFTER_PHOTO', 'AFTER_VIDEO'];
            for (const file of files) {
                if (!allowedCategories.includes(file.category)) {
                    errors.push(`File ${file.originalFilename} is not valid ${mediaType} media`);
                }
                else {
                    mediaFiles.push(file);
                }
            }
            if (errors.length > 0) {
                return { success: false, mediaFiles, errors };
            }
            for (const mediaFile of mediaFiles) {
                mediaFile.ticketId = ticketId;
            }
            await this.mediaFileRepository.save(mediaFiles);
            this.logger.log(`Successfully associated ${mediaFiles.length} ${mediaType} media files with ticket ${ticketId}`);
            return { success: true, mediaFiles, errors };
        }
        catch (error) {
            this.logger.error(`Failed to associate ${mediaType} media: ${error.message}`);
            errors.push(`Failed to associate media: ${error.message}`);
            return { success: false, mediaFiles, errors };
        }
    }
    async getBeforeAfterMediaSummary(ticketId, userId) {
        this.logger.log(`Getting before/after media summary for ticket ${ticketId}`);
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
    async updateBeforeAfterMediaMetadata(ticketId, mediaFileId, metadata, userId) {
        const errors = [];
        try {
            await this.findOne(ticketId, userId);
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
            const validCategories = ['BEFORE_PHOTO', 'BEFORE_VIDEO', 'AFTER_PHOTO', 'AFTER_VIDEO'];
            if (!validCategories.includes(mediaFile.category)) {
                errors.push('Only before/after media metadata can be updated');
                return { success: false, errors };
            }
            mediaFile.metadata = {
                ...mediaFile.metadata,
                ...metadata,
                updatedAt: new Date().toISOString()
            };
            await this.mediaFileRepository.save(mediaFile);
            this.logger.log(`Updated metadata for ${mediaFile.category} ${mediaFileId}`);
            return { success: true, errors };
        }
        catch (error) {
            this.logger.error(`Failed to update media metadata: ${error.message}`);
            errors.push(`Failed to update metadata: ${error.message}`);
            return { success: false, errors };
        }
    }
};
exports.TicketService = TicketService;
exports.TicketService = TicketService = TicketService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(media_file_entity_1.MediaFile)),
    __param(3, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        quote_service_1.QuoteService, typeof (_a = typeof common_1.HttpService !== "undefined" && common_1.HttpService) === "function" ? _a : Object, config_1.ConfigService, typeof (_b = typeof common_1.EventEmitter2 !== "undefined" && common_1.EventEmitter2) === "function" ? _b : Object])
], TicketService);
//# sourceMappingURL=ticket.service.js.map