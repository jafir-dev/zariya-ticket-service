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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const supervisor_guard_1 = require("../guards/supervisor.guard");
const user_entity_1 = require("../entities/user.entity");
const ticket_service_1 = require("../services/ticket.service");
const create_ticket_dto_1 = require("../dto/create-ticket.dto");
const update_ticket_dto_1 = require("../dto/update-ticket.dto");
const get_tickets_query_dto_1 = require("../dto/get-tickets-query.dto");
const ticket_response_dto_1 = require("../dto/ticket-response.dto");
const supervisor_ticket_response_dto_1 = require("../dto/supervisor-ticket-response.dto");
const assign_technician_dto_1 = require("../dto/assign-technician.dto");
const technician_ticket_response_dto_1 = require("../dto/technician-ticket-response.dto");
const update_status_dto_1 = require("../dto/update-status.dto");
const create_quote_dto_1 = require("../dto/create-quote.dto");
const quote_response_dto_1 = require("../dto/quote-response.dto");
const approve_quote_dto_1 = require("../dto/approve-quote.dto");
const decline_quote_dto_1 = require("../dto/decline-quote.dto");
const quote_decision_response_dto_1 = require("../dto/quote-decision-response.dto");
const ticket_entity_1 = require("../entities/ticket.entity");
const quote_service_1 = require("../services/quote.service");
const quote_decision_service_1 = require("../services/quote-decision.service");
const otp_service_1 = require("../services/otp.service");
const otp_request_dto_1 = require("../dto/otp-request.dto");
const technician_guard_1 = require("../guards/technician.guard");
const material_request_service_1 = require("../services/material-request.service");
const create_material_request_dto_1 = require("../dto/create-material-request.dto");
const material_request_response_dto_1 = require("../dto/material-request-response.dto");
let TicketController = class TicketController {
    constructor(ticketService, quoteService, quoteDecisionService, otpService, materialRequestService) {
        this.ticketService = ticketService;
        this.quoteService = quoteService;
        this.quoteDecisionService = quoteDecisionService;
        this.otpService = otpService;
        this.materialRequestService = materialRequestService;
    }
    async create(createTicketDto, req) {
        const userId = req.user.userId;
        const ticket = await this.ticketService.create(createTicketDto, userId);
        return {
            success: true,
            message: 'Ticket created successfully',
            data: ticket,
        };
    }
    async findAll(query, req) {
        const userId = req.user.userId;
        const { tickets, total } = await this.ticketService.findAll(query, userId);
        return {
            success: true,
            message: 'Tickets retrieved successfully',
            data: {
                tickets,
                pagination: {
                    page: query.page || 1,
                    limit: query.limit || 10,
                    total,
                    pages: Math.ceil(total / (query.limit || 10)),
                },
            },
        };
    }
    async findOne(id, req) {
        const userId = req.user.userId;
        const ticket = await this.ticketService.findOne(id, userId);
        return {
            success: true,
            message: 'Ticket retrieved successfully',
            data: ticket,
        };
    }
    async update(id, updateTicketDto, req) {
        const userId = req.user.userId;
        const ticket = await this.ticketService.update(id, updateTicketDto, userId);
        return {
            success: true,
            message: 'Ticket updated successfully',
            data: ticket,
        };
    }
    async remove(id, req) {
        const userId = req.user.userId;
        await this.ticketService.remove(id, userId);
        return {
            success: true,
            message: 'Ticket deleted successfully',
        };
    }
    async assignTicket(id, body, req) {
        const userId = req.user.userId;
        const ticket = await this.ticketService.assignTicket(id, body.assigneeId, userId);
        return {
            success: true,
            message: 'Ticket assigned successfully',
            data: ticket,
        };
    }
    async generateCompletionOtp(id, req) {
        const userId = req.user.userId;
        const { otp } = await this.ticketService.generateCompletionOtp(id, userId);
        return {
            success: true,
            message: 'Completion OTP generated successfully',
            data: { otp },
        };
    }
    async verifyCompletionOtp(id, body) {
        const isValid = await this.ticketService.verifyCompletionOtp(id, body.otp);
        return {
            success: true,
            message: 'OTP verified successfully, ticket completed',
            data: { isValid },
        };
    }
    async requestCompletionOtp(ticketId, req) {
        const technicianId = req.user.userId;
        const result = await this.otpService.requestCompletionOtp(ticketId, technicianId);
        return {
            success: result.success,
            message: result.message,
            otpExpiresAt: result.otpExpiresAt,
        };
    }
    async completeTicketWithOtp(ticketId, verificationDto, req) {
        const technicianId = req.user.userId;
        if (verificationDto.ticketId !== ticketId) {
            throw new common_1.HttpException('Ticket ID mismatch', common_1.HttpStatus.BAD_REQUEST);
        }
        const result = await this.otpService.verifyOtpAndCompleteTicket(ticketId, verificationDto.otp, technicianId);
        return {
            success: result.success,
            message: result.message,
            ticket: result.ticket,
        };
    }
    async getSupervisorTickets(status, propertyId, page, limit, req) {
        const supervisorId = req.user.userId;
        const result = await this.ticketService.getSupervisorTickets(supervisorId, page || 1, limit || 10, status, propertyId);
        return {
            success: true,
            message: 'Supervisor tickets retrieved successfully',
            data: result,
        };
    }
    async getAvailableTechnicians(propertyId) {
        const result = await this.ticketService.getAvailableTechnicians(propertyId);
        return {
            success: true,
            message: 'Available technicians retrieved successfully',
            data: result,
        };
    }
    async assignTechnician(ticketId, request, req) {
        const supervisorId = req.user.userId;
        const result = await this.ticketService.assignTechnician(ticketId, request, supervisorId);
        return {
            success: true,
            message: 'Technician assigned successfully',
            data: result,
        };
    }
    async getTechnicianTickets(query, req) {
        const technicianId = req.user.userId;
        const result = await this.ticketService.getTechnicianTickets(technicianId, query);
        return {
            success: true,
            message: 'Technician tickets retrieved successfully',
            data: result,
        };
    }
    async updateTicketStatus(ticketId, request, req) {
        const technicianId = req.user.userId;
        const result = await this.ticketService.updateTicketStatus(ticketId, request, technicianId);
        return {
            success: true,
            message: 'Ticket status updated successfully',
            data: result,
        };
    }
    async createQuote(ticketId, request, req) {
        const supervisorId = req.user.userId;
        const result = await this.ticketService.createQuote(ticketId, request, supervisorId);
        return {
            success: true,
            message: 'Quote created successfully',
            data: result,
        };
    }
    async getQuote(ticketId, req) {
        const userId = req.user.userId;
        const result = await this.ticketService.getQuote(ticketId, userId);
        return {
            success: true,
            message: 'Quote retrieved successfully',
            data: result,
        };
    }
    async approveQuote(ticketId, request, req) {
        const tenantId = req.user.userId;
        const result = await this.quoteDecisionService.approveQuote(ticketId, request, tenantId);
        return {
            success: true,
            message: 'Quote approved successfully',
            data: result,
        };
    }
    async declineQuote(ticketId, request, req) {
        const tenantId = req.user.userId;
        const result = await this.quoteDecisionService.declineQuote(ticketId, request, tenantId);
        return {
            success: true,
            message: 'Quote declined successfully',
            data: result,
        };
    }
    async addMediaFiles(ticketId, request, req) {
        const userId = req.user.userId;
        const ticket = await this.ticketService.addMediaFilesToTicket(ticketId, request.mediaFileIds, userId);
        return {
            success: true,
            message: 'Media files added successfully',
            data: ticket,
        };
    }
    async removeMediaFile(ticketId, mediaFileId, req) {
        const userId = req.user.userId;
        await this.ticketService.removeMediaFileFromTicket(ticketId, mediaFileId, userId);
        return {
            success: true,
            message: 'Media file removed successfully',
        };
    }
    async getTicketVideos(ticketId, req) {
        const userId = req.user.userId;
        const videoFiles = await this.ticketService.getTicketVideoFiles(ticketId, userId);
        return {
            success: true,
            message: 'Video files retrieved successfully',
            data: {
                videos: videoFiles,
                total: videoFiles.length,
            },
        };
    }
    async validateVideoFiles(request, req) {
        const userId = req.user.userId;
        const validation = await this.ticketService.validateVideoFilesForTicket(request.mediaFileIds, userId);
        return {
            success: validation.isValid,
            message: validation.isValid ? 'Video files validated successfully' : 'Video files validation failed',
            data: {
                isValid: validation.isValid,
                errors: validation.errors,
                videoFiles: validation.videoFiles,
            },
        };
    }
    async getBeforeMedia(ticketId, req) {
        const userId = req.user.userId;
        const beforeMedia = await this.ticketService.getBeforeMediaForTicket(ticketId, userId);
        return {
            success: true,
            message: 'Before media retrieved successfully',
            data: {
                files: beforeMedia,
                total: beforeMedia.length,
            },
        };
    }
    async getAfterMedia(ticketId, req) {
        const userId = req.user.userId;
        const afterMedia = await this.ticketService.getAfterMediaForTicket(ticketId, userId);
        return {
            success: true,
            message: 'After media retrieved successfully',
            data: {
                files: afterMedia,
                total: afterMedia.length,
            },
        };
    }
    async getBeforeAfterMediaSummary(ticketId, req) {
        const userId = req.user.userId;
        const summary = await this.ticketService.getBeforeAfterMediaSummary(ticketId, userId);
        return {
            success: true,
            message: 'Before/after media summary retrieved successfully',
            data: summary,
        };
    }
    async associateBeforeMedia(ticketId, request, req) {
        const userId = req.user.userId;
        const result = await this.ticketService.associateBeforeAfterMedia(ticketId, request.mediaFileIds, userId, 'before');
        return {
            success: result.success,
            message: result.success ? 'Before media associated successfully' : 'Failed to associate before media',
            data: {
                mediaFiles: result.mediaFiles,
                errors: result.errors,
            },
        };
    }
    async associateAfterMedia(ticketId, request, req) {
        const userId = req.user.userId;
        const result = await this.ticketService.associateBeforeAfterMedia(ticketId, request.mediaFileIds, userId, 'after');
        return {
            success: result.success,
            message: result.success ? 'After media associated successfully' : 'Failed to associate after media',
            data: {
                mediaFiles: result.mediaFiles,
                errors: result.errors,
            },
        };
    }
    async updateMediaMetadata(ticketId, mediaFileId, request, req) {
        const userId = req.user.userId;
        const result = await this.ticketService.updateBeforeAfterMediaMetadata(ticketId, mediaFileId, request.metadata, userId);
        return {
            success: result.success,
            message: result.success ? 'Media metadata updated successfully' : 'Failed to update media metadata',
            data: {
                errors: result.errors,
            },
        };
    }
    async createMaterialRequest(ticketId, createDto, req) {
        const userId = req.user.userId;
        const materialRequest = await this.materialRequestService.createMaterialRequest({ ...createDto, ticketId }, userId);
        return {
            success: true,
            message: 'Material request created successfully',
            data: materialRequest,
        };
    }
};
exports.TicketController = TicketController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.Throttle)({ default: { limit: 20, ttl: 60000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.CREATED, description: 'Ticket created successfully', type: ticket_response_dto_1.TicketResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid input data' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Too many ticket creation requests' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_ticket_dto_1.CreateTicketDto, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get tickets for current user' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Tickets retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiQuery)({ name: 'status', required: false, enum: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_QUOTE_APPROVAL', 'QUOTE_APPROVED', 'QUOTE_DECLINED', 'COMPLETED', 'CANCELLED'] }),
    (0, swagger_1.ApiQuery)({ name: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] }),
    (0, swagger_1.ApiQuery)({ name: 'category', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'propertyId', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'sortBy', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [get_tickets_query_dto_1.GetTicketsQueryDto, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get ticket by ID' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket retrieved successfully', type: ticket_response_dto_1.TicketResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "findOne", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket updated successfully', type: ticket_response_dto_1.TicketResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid input data' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_ticket_dto_1.UpdateTicketDto, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket deleted successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Cannot delete ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "remove", null);
__decorate([
    (0, common_1.Put)(':id/assign'),
    (0, swagger_1.ApiOperation)({ summary: 'Assign ticket to a user' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket assigned successfully', type: ticket_response_dto_1.TicketResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid assignee' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "assignTicket", null);
__decorate([
    (0, common_1.Post)(':id/completion-otp'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate completion OTP for ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'OTP generated successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Cannot generate OTP' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "generateCompletionOtp", null);
__decorate([
    (0, common_1.Post)(':id/verify-otp'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify completion OTP and complete ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'OTP verified successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid OTP' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "verifyCompletionOtp", null);
__decorate([
    (0, common_1.Post)(':id/otp/request'),
    (0, common_1.UseGuards)(technician_guard_1.TechnicianGuard),
    (0, common_1.Throttle)({ default: { limit: 3, ttl: 3600000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Request completion OTP for ticket (Technician only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'OTP requested successfully', type: otp_request_dto_1.OtpResponseDto }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Not assigned to ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid ticket status for OTP' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Too many OTP requests' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.INTERNAL_SERVER_ERROR, description: 'Failed to send OTP email' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "requestCompletionOtp", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    (0, common_1.UseGuards)(technician_guard_1.TechnicianGuard),
    (0, common_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Complete ticket with OTP verification (Technician only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket completed successfully', type: otp_request_dto_1.OtpVerificationResponseDto }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Not assigned to ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Invalid or expired OTP' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Maximum OTP attempts exceeded' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Ticket cannot be completed' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.INTERNAL_SERVER_ERROR, description: 'Failed to complete ticket' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, otp_request_dto_1.OtpVerificationDto, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "completeTicketWithOtp", null);
__decorate([
    (0, common_1.Get)('supervisor'),
    (0, swagger_1.ApiOperation)({ summary: 'Get tickets for supervisor dashboard' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Supervisor tickets retrieved successfully', type: supervisor_ticket_response_dto_1.SupervisorTicketListResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiQuery)({ name: 'status', required: false, enum: Object.values(ticket_entity_1.TicketStatus) }),
    (0, swagger_1.ApiQuery)({ name: 'propertyId', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('propertyId')),
    __param(2, (0, common_1.Query)('page')),
    __param(3, (0, common_1.Query)('limit')),
    __param(4, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Number, Number, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getSupervisorTickets", null);
__decorate([
    (0, common_1.Get)('technicians/available'),
    (0, swagger_1.ApiOperation)({ summary: 'Get available technicians for assignment' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Available technicians retrieved successfully', type: assign_technician_dto_1.TechnicianListResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiQuery)({ name: 'propertyId', required: true, description: 'Property ID to get technicians for' }),
    __param(0, (0, common_1.Query)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getAvailableTechnicians", null);
__decorate([
    (0, common_1.Put)(':id/assign-technician'),
    (0, swagger_1.ApiOperation)({ summary: 'Assign technician to ticket (Supervisor only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Technician assigned successfully', type: assign_technician_dto_1.AssignTechnicianResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or technician not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid assignment request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, assign_technician_dto_1.AssignTechnicianRequest, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "assignTechnician", null);
__decorate([
    (0, common_1.Get)('technician'),
    (0, swagger_1.ApiOperation)({ summary: 'Get tickets assigned to current technician' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Technician tickets retrieved successfully', type: technician_ticket_response_dto_1.TechnicianTicketListResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiQuery)({ name: 'status', required: false, enum: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_QUOTE_APPROVAL', 'QUOTE_APPROVED', 'QUOTE_DECLINED', 'COMPLETED', 'CANCELLED'] }),
    (0, swagger_1.ApiQuery)({ name: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] }),
    (0, swagger_1.ApiQuery)({ name: 'propertyId', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'sortBy', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_a = typeof technician_ticket_response_dto_1.TechnicianTicketQueryDto !== "undefined" && technician_ticket_response_dto_1.TechnicianTicketQueryDto) === "function" ? _a : Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getTechnicianTickets", null);
__decorate([
    (0, common_1.Put)(':id/status'),
    (0, common_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Update ticket status (Technician only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Ticket status updated successfully', type: update_status_dto_1.TicketStatusUpdateResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid status update request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_status_dto_1.UpdateTicketStatusRequest, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "updateTicketStatus", null);
__decorate([
    (0, common_1.Post)(':id/quote'),
    (0, common_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, supervisor_guard_1.SupervisorGuard),
    (0, supervisor_guard_1.Roles)(user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Create quote for ticket (Supervisor only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.CREATED, description: 'Quote created successfully', type: quote_response_dto_1.QuoteResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid quote creation request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote creation requests' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_quote_dto_1.CreateQuoteRequest, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "createQuote", null);
__decorate([
    (0, common_1.Get)(':id/quote'),
    (0, swagger_1.ApiOperation)({ summary: 'Get quote for ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Quote retrieved successfully', type: quote_response_dto_1.QuoteResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getQuote", null);
__decorate([
    (0, common_1.Put)(':id/quote/approve'),
    (0, common_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Approve quote for ticket (Tenant only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Quote approved successfully', type: quote_decision_response_dto_1.QuoteDecisionResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid quote approval request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote approval requests' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, approve_quote_dto_1.ApproveQuoteRequest, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "approveQuote", null);
__decorate([
    (0, common_1.Put)(':id/quote/decline'),
    (0, common_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Decline quote for ticket (Tenant only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Quote declined successfully', type: quote_decision_response_dto_1.QuoteDecisionResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid quote decline request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote decline requests' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, decline_quote_dto_1.DeclineQuoteRequest, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "declineQuote", null);
__decorate([
    (0, common_1.Post)(':id/media-files'),
    (0, swagger_1.ApiOperation)({ summary: 'Add media files to ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Media files added successfully', type: ticket_response_dto_1.TicketResponse }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid media files' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "addMediaFiles", null);
__decorate([
    (0, common_1.Delete)(':id/media-files/:mediaFileId'),
    (0, swagger_1.ApiOperation)({ summary: 'Remove media file from ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Media file removed successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or media file not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid media file' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    (0, swagger_1.ApiParam)({ name: 'mediaFileId', description: 'Media file ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('mediaFileId')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "removeMediaFile", null);
__decorate([
    (0, common_1.Get)(':id/videos'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all video files for a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Video files retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getTicketVideos", null);
__decorate([
    (0, common_1.Post)('validate-video-files'),
    (0, swagger_1.ApiOperation)({ summary: 'Validate video files for ticket creation' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Video files validated successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid video files' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "validateVideoFiles", null);
__decorate([
    (0, common_1.Get)(':id/media/before'),
    (0, swagger_1.ApiOperation)({ summary: 'Get before media for a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Before media retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getBeforeMedia", null);
__decorate([
    (0, common_1.Get)(':id/media/after'),
    (0, swagger_1.ApiOperation)({ summary: 'Get after media for a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'After media retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getAfterMedia", null);
__decorate([
    (0, common_1.Get)(':id/media/before-after-summary'),
    (0, swagger_1.ApiOperation)({ summary: 'Get before/after media summary for a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Before/after media summary retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "getBeforeAfterMediaSummary", null);
__decorate([
    (0, common_1.Post)(':id/media/before/associate'),
    (0, swagger_1.ApiOperation)({ summary: 'Associate before media with a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Before media associated successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid media files or access denied' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "associateBeforeMedia", null);
__decorate([
    (0, common_1.Post)(':id/media/after/associate'),
    (0, swagger_1.ApiOperation)({ summary: 'Associate after media with a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'After media associated successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid media files or access denied' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "associateAfterMedia", null);
__decorate([
    (0, common_1.Put)(':id/media/:mediaFileId/metadata'),
    (0, swagger_1.ApiOperation)({ summary: 'Update before/after media metadata' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Media metadata updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid metadata or access denied' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or media file not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    (0, swagger_1.ApiParam)({ name: 'mediaFileId', description: 'Media file ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('mediaFileId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "updateMediaMetadata", null);
__decorate([
    (0, common_1.Post)(':id/material-requests'),
    (0, swagger_1.ApiOperation)({ summary: 'Create material request for a ticket' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.CREATED, description: 'Material request created successfully', type: material_request_response_dto_1.MaterialRequestResponseDto }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid input data' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Access denied' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket not found' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_material_request_dto_1.CreateMaterialRequestDto, Object]),
    __metadata("design:returntype", Promise)
], TicketController.prototype, "createMaterialRequest", null);
exports.TicketController = TicketController = __decorate([
    (0, swagger_1.ApiTags)('tickets'),
    (0, common_1.Controller)('tickets'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [ticket_service_1.TicketService,
        quote_service_1.QuoteService,
        quote_decision_service_1.QuoteDecisionService,
        otp_service_1.OtpService,
        material_request_service_1.MaterialRequestService])
], TicketController);
//# sourceMappingURL=ticket.controller.js.map