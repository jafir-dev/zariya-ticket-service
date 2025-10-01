import { HttpService, EventEmitter2 } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity';
import { MediaFile } from '../entities/media-file.entity';
import { User } from '../entities/user.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { GetTicketsQueryDto } from '../dto/get-tickets-query.dto';
import { TicketStatus } from '../entities/ticket.entity';
import { SupervisorTicketListResponse } from '../dto/supervisor-ticket-response.dto';
import { AssignTechnicianRequest, AssignTechnicianResponse, TechnicianListResponse } from '../dto/assign-technician.dto';
import { TechnicianTicketQueryDto, TechnicianTicketListResponse } from '../dto/technician-ticket-response.dto';
import { UpdateTicketStatusRequest, TicketStatusUpdateResponse } from '../dto/update-status.dto';
import { CreateQuoteRequest } from '../dto/create-quote.dto';
import { QuoteResponse } from '../dto/quote-response.dto';
import { QuoteService } from './quote.service';
import { ConfigService } from '@nestjs/config';
export declare class TicketService {
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly mediaFileRepository;
    private readonly assignmentRepository;
    private readonly quoteService;
    private readonly httpService;
    private readonly configService;
    private readonly eventEmitter;
    private readonly logger;
    constructor(ticketRepository: Repository<Ticket>, userRepository: Repository<User>, mediaFileRepository: Repository<MediaFile>, assignmentRepository: Repository<TicketAssignment>, quoteService: QuoteService, httpService: HttpService, configService: ConfigService, eventEmitter: EventEmitter2);
    create(createTicketDto: CreateTicketDto, creatorId: string): Promise<Ticket>;
    findAll(query: GetTicketsQueryDto, userId?: string): Promise<{
        tickets: Ticket[];
        total: number;
    }>;
    findOne(id: string, userId?: string): Promise<Ticket>;
    update(id: string, updateTicketDto: UpdateTicketDto, userId?: string): Promise<Ticket>;
    remove(id: string, userId?: string): Promise<void>;
    assignTicket(id: string, assigneeId: string, userId: string): Promise<Ticket>;
    generateCompletionOtp(id: string, userId: string): Promise<{
        otp: string;
    }>;
    verifyCompletionOtp(id: string, otp: string): Promise<boolean>;
    private findSupervisorForProperty;
    private validateStatusTransition;
    getSupervisorTickets(supervisorId: string, page?: number, limit?: number, status?: TicketStatus, propertyId?: string): Promise<SupervisorTicketListResponse>;
    getAvailableTechnicians(propertyId: string): Promise<TechnicianListResponse>;
    assignTechnician(ticketId: string, request: AssignTechnicianRequest, supervisorId: string): Promise<AssignTechnicianResponse>;
    private transformToSupervisorResponse;
    private getTechnicianAvailability;
    getTechnicianTickets(technicianId: string, query: TechnicianTicketQueryDto): Promise<TechnicianTicketListResponse>;
    updateTicketStatus(ticketId: string, request: UpdateTicketStatusRequest, technicianId: string): Promise<TicketStatusUpdateResponse>;
    createQuote(ticketId: string, request: CreateQuoteRequest, supervisorId: string): Promise<QuoteResponse>;
    getQuote(ticketId: string, userId: string): Promise<QuoteResponse>;
    private sendQuoteNotification;
    private transformToTechnicianResponse;
    private sendCompletionNotifications;
    associateMediaFilesWithTicket(ticketId: string, mediaFileIds: string[], userId: string): Promise<void>;
    addMediaFilesToTicket(ticketId: string, mediaFileIds: string[], userId: string): Promise<Ticket>;
    removeMediaFileFromTicket(ticketId: string, mediaFileId: string, userId: string): Promise<void>;
    getTicketVideoFiles(ticketId: string, userId?: string): Promise<MediaFile[]>;
    validateVideoFilesForTicket(mediaFileIds: string[], userId: string): Promise<{
        isValid: boolean;
        errors: string[];
        videoFiles: MediaFile[];
    }>;
    getBeforeMediaForTicket(ticketId: string, userId?: string): Promise<MediaFile[]>;
    getAfterMediaForTicket(ticketId: string, userId?: string): Promise<MediaFile[]>;
    validateBeforeAfterMediaAccess(ticketId: string, userId: string, mediaType: 'before' | 'after'): Promise<{
        hasAccess: boolean;
        ticket?: Ticket;
        errors: string[];
    }>;
    associateBeforeAfterMedia(ticketId: string, mediaFileIds: string[], userId: string, mediaType: 'before' | 'after'): Promise<{
        success: boolean;
        mediaFiles: MediaFile[];
        errors: string[];
    }>;
    getBeforeAfterMediaSummary(ticketId: string, userId?: string): Promise<{
        beforeCount: number;
        afterCount: number;
        beforeFiles: MediaFile[];
        afterFiles: MediaFile[];
        hasCompleteBeforeAfter: boolean;
    }>;
    updateBeforeAfterMediaMetadata(ticketId: string, mediaFileId: string, metadata: any, userId: string): Promise<{
        success: boolean;
        errors: string[];
    }>;
}
