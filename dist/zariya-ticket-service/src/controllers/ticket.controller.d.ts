import { TicketService } from '../services/ticket.service';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { GetTicketsQueryDto } from '../dto/get-tickets-query.dto';
import { Ticket } from '../entities/ticket.entity';
import { SupervisorTicketListResponse } from '../dto/supervisor-ticket-response.dto';
import { AssignTechnicianRequest, AssignTechnicianResponse, TechnicianListResponse } from '../dto/assign-technician.dto';
import { TechnicianTicketQueryDto } from '../dto/technician-ticket-query.dto';
import { TechnicianTicketListResponse } from '../dto/technician-ticket-response.dto';
import { UpdateTicketStatusRequest, TicketStatusUpdateResponse } from '../dto/update-status.dto';
import { CreateQuoteRequest } from '../dto/create-quote.dto';
import { QuoteResponse } from '../dto/quote-response.dto';
import { ApproveQuoteRequest } from '../dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../dto/decline-quote.dto';
import { QuoteDecisionResponse } from '../dto/quote-decision-response.dto';
import { TicketStatus } from '../entities/ticket.entity';
import { QuoteService } from '../services/quote.service';
import { QuoteDecisionService } from '../services/quote-decision.service';
import { OtpService } from '../services/otp.service';
import { OtpVerificationDto, OtpResponseDto, OtpVerificationResponseDto } from '../dto/otp-request.dto';
import { MaterialRequestService } from '../services/material-request.service';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';
export declare class TicketController {
    private readonly ticketService;
    private readonly quoteService;
    private readonly quoteDecisionService;
    private readonly otpService;
    private readonly materialRequestService;
    constructor(ticketService: TicketService, quoteService: QuoteService, quoteDecisionService: QuoteDecisionService, otpService: OtpService, materialRequestService: MaterialRequestService);
    create(createTicketDto: CreateTicketDto, req: any): Promise<{
        success: boolean;
        message: string;
        data: Ticket;
    }>;
    findAll(query: GetTicketsQueryDto, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            tickets: Ticket[];
            pagination: {
                page: number;
                limit: number;
                total: number;
                pages: number;
            };
        };
    }>;
    findOne(id: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: Ticket;
    }>;
    update(id: string, updateTicketDto: UpdateTicketDto, req: any): Promise<{
        success: boolean;
        message: string;
        data: Ticket;
    }>;
    remove(id: string, req: any): Promise<{
        success: boolean;
        message: string;
    }>;
    assignTicket(id: string, body: {
        assigneeId: string;
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: Ticket;
    }>;
    generateCompletionOtp(id: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            otp: string;
        };
    }>;
    verifyCompletionOtp(id: string, body: {
        otp: string;
    }): Promise<{
        success: boolean;
        message: string;
        data: {
            isValid: boolean;
        };
    }>;
    requestCompletionOtp(ticketId: string, req: any): Promise<OtpResponseDto>;
    completeTicketWithOtp(ticketId: string, verificationDto: OtpVerificationDto, req: any): Promise<OtpVerificationResponseDto>;
    getSupervisorTickets(status?: TicketStatus, propertyId?: string, page?: number, limit?: number, req?: any): Promise<{
        success: boolean;
        message: string;
        data: SupervisorTicketListResponse;
    }>;
    getAvailableTechnicians(propertyId: string): Promise<{
        success: boolean;
        message: string;
        data: TechnicianListResponse;
    }>;
    assignTechnician(ticketId: string, request: AssignTechnicianRequest, req?: any): Promise<{
        success: boolean;
        message: string;
        data: AssignTechnicianResponse;
    }>;
    getTechnicianTickets(query: TechnicianTicketQueryDto, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TechnicianTicketListResponse;
    }>;
    updateTicketStatus(ticketId: string, request: UpdateTicketStatusRequest, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketStatusUpdateResponse;
    }>;
    createQuote(ticketId: string, request: CreateQuoteRequest, req?: any): Promise<{
        success: boolean;
        message: string;
        data: QuoteResponse;
    }>;
    getQuote(ticketId: string, req?: any): Promise<{
        success: boolean;
        message: string;
        data: QuoteResponse;
    }>;
    approveQuote(ticketId: string, request: ApproveQuoteRequest, req?: any): Promise<{
        success: boolean;
        message: string;
        data: QuoteDecisionResponse;
    }>;
    declineQuote(ticketId: string, request: DeclineQuoteRequest, req?: any): Promise<{
        success: boolean;
        message: string;
        data: QuoteDecisionResponse;
    }>;
    addMediaFiles(ticketId: string, request: {
        mediaFileIds: string[];
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: Ticket;
    }>;
    removeMediaFile(ticketId: string, mediaFileId: string, req: any): Promise<{
        success: boolean;
        message: string;
    }>;
    getTicketVideos(ticketId: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            videos: import("../entities/media-file.entity").MediaFile[];
            total: number;
        };
    }>;
    validateVideoFiles(request: {
        mediaFileIds: string[];
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            isValid: boolean;
            errors: string[];
            videoFiles: import("../entities/media-file.entity").MediaFile[];
        };
    }>;
    getBeforeMedia(ticketId: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            files: import("../entities/media-file.entity").MediaFile[];
            total: number;
        };
    }>;
    getAfterMedia(ticketId: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            files: import("../entities/media-file.entity").MediaFile[];
            total: number;
        };
    }>;
    getBeforeAfterMediaSummary(ticketId: string, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            beforeCount: number;
            afterCount: number;
            beforeFiles: import("../entities/media-file.entity").MediaFile[];
            afterFiles: import("../entities/media-file.entity").MediaFile[];
            hasCompleteBeforeAfter: boolean;
        };
    }>;
    associateBeforeMedia(ticketId: string, request: {
        mediaFileIds: string[];
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            mediaFiles: import("../entities/media-file.entity").MediaFile[];
            errors: string[];
        };
    }>;
    associateAfterMedia(ticketId: string, request: {
        mediaFileIds: string[];
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            mediaFiles: import("../entities/media-file.entity").MediaFile[];
            errors: string[];
        };
    }>;
    updateMediaMetadata(ticketId: string, mediaFileId: string, request: {
        metadata: any;
    }, req: any): Promise<{
        success: boolean;
        message: string;
        data: {
            errors: string[];
        };
    }>;
    createMaterialRequest(ticketId: string, createDto: CreateMaterialRequestDto, req: any): Promise<{
        success: boolean;
        message: string;
        data: MaterialRequestResponseDto;
    }>;
}
