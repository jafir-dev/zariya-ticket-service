import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
  // Throttle,
  HttpException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { SupervisorGuard, Roles } from '../guards/supervisor.guard';
import { UserRole } from '../entities/user.entity';
import { TicketService } from '../services/ticket.service';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { GetTicketsQueryDto } from '../dto/get-tickets-query.dto';
import { TicketResponse } from '../dto/ticket-response.dto';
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
import { OtpRequestDto, OtpVerificationDto, OtpResponseDto, OtpVerificationResponseDto } from '../dto/otp-request.dto';
import { TechnicianGuard } from '../guards/technician.guard';
import { MaterialRequestService } from '../services/material-request.service';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';

@ApiTags('tickets')
@Controller('tickets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TicketController {
  constructor(
    private readonly ticketService: TicketService,
    private readonly quoteService: QuoteService,
    private readonly quoteDecisionService: QuoteDecisionService,
    private readonly otpService: OtpService,
    private readonly materialRequestService: MaterialRequestService,
  ) {}

  @Post()
  // Throttle - will be implemented when rate limiting is needed (20 ticket creations per minute)
  @ApiOperation({ summary: 'Create a new ticket' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Ticket created successfully', type: TicketResponse })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many ticket creation requests' })
  async create(@Body() createTicketDto: CreateTicketDto, @Request() req) {
    const userId = req.user.userId;
    const ticket = await this.ticketService.create(createTicketDto, userId);
    return {
      success: true,
      message: 'Ticket created successfully',
      data: ticket,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get tickets for current user' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tickets retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiQuery({ name: 'status', required: false, enum: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_QUOTE_APPROVAL', 'QUOTE_APPROVED', 'QUOTE_DECLINED', 'COMPLETED', 'CANCELLED'] })
  @ApiQuery({ name: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] })
  async findAll(@Query() query: GetTicketsQueryDto, @Request() req) {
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

  @Get(':id')
  @ApiOperation({ summary: 'Get ticket by ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket retrieved successfully', type: TicketResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async findOne(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    const ticket = await this.ticketService.findOne(id, userId);

    return {
      success: true,
      message: 'Ticket retrieved successfully',
      data: ticket,
    };
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket updated successfully', type: TicketResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async update(@Param('id') id: string, @Body() updateTicketDto: UpdateTicketDto, @Request() req) {
    const userId = req.user.userId;
    const ticket = await this.ticketService.update(id, updateTicketDto, userId);

    return {
      success: true,
      message: 'Ticket updated successfully',
      data: ticket,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket deleted successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot delete ticket' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async remove(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    await this.ticketService.remove(id, userId);

    return {
      success: true,
      message: 'Ticket deleted successfully',
    };
  }

  @Put(':id/assign')
  @ApiOperation({ summary: 'Assign ticket to a user' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket assigned successfully', type: TicketResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid assignee' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async assignTicket(
    @Param('id') id: string,
    @Body() body: { assigneeId: string },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const ticket = await this.ticketService.assignTicket(id, body.assigneeId, userId);

    return {
      success: true,
      message: 'Ticket assigned successfully',
      data: ticket,
    };
  }

  @Post(':id/completion-otp')
  @ApiOperation({ summary: 'Generate completion OTP for ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP generated successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot generate OTP' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async generateCompletionOtp(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    const { otp } = await this.ticketService.generateCompletionOtp(id, userId);

    return {
      success: true,
      message: 'Completion OTP generated successfully',
      data: { otp },
    };
  }

  @Post(':id/verify-otp')
  @ApiOperation({ summary: 'Verify completion OTP and complete ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP verified successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid OTP' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async verifyCompletionOtp(
    @Param('id') id: string,
    @Body() body: { otp: string },
  ) {
    const isValid = await this.ticketService.verifyCompletionOtp(id, body.otp);

    return {
      success: true,
      message: 'OTP verified successfully, ticket completed',
      data: { isValid },
    };
  }

  // OTP Completion Flow Endpoints
  @Post(':id/otp/request')
  @UseGuards(TechnicianGuard)
  // Throttle - will be implemented when rate limiting is needed (3 requests per hour)
  @ApiOperation({ summary: 'Request completion OTP for ticket (Technician only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'OTP requested successfully', type: OtpResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Not assigned to ticket' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid ticket status for OTP' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many OTP requests' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Failed to send OTP email' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async requestCompletionOtp(@Param('id') ticketId: string, @Request() req): Promise<OtpResponseDto> {
    const technicianId = req.user.userId;
    const result = await this.otpService.requestCompletionOtp(ticketId, technicianId);

    return {
      success: result.success,
      message: result.message,
      otpExpiresAt: result.otpExpiresAt,
    };
  }

  @Post(':id/complete')
  @UseGuards(TechnicianGuard)
  // Throttle - will be implemented when rate limiting is needed (5 requests per minute)
  @ApiOperation({ summary: 'Complete ticket with OTP verification (Technician only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket completed successfully', type: OtpVerificationResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Not assigned to ticket' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid or expired OTP' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Maximum OTP attempts exceeded' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Ticket cannot be completed' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Failed to complete ticket' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async completeTicketWithOtp(
    @Param('id') ticketId: string,
    @Body() verificationDto: OtpVerificationDto,
    @Request() req,
  ): Promise<OtpVerificationResponseDto> {
    const technicianId = req.user.userId;

    // Verify ticket ID matches
    if (verificationDto.ticketId !== ticketId) {
      throw new HttpException('Ticket ID mismatch', HttpStatus.BAD_REQUEST);
    }

    const result = await this.otpService.verifyOtpAndCompleteTicket(
      ticketId,
      verificationDto.otp,
      technicianId
    );

    return {
      success: result.success,
      message: result.message,
      ticket: result.ticket,
    };
  }

  // Supervisor Dashboard Endpoints
  @Get('supervisor')
  @ApiOperation({ summary: 'Get tickets for supervisor dashboard' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Supervisor tickets retrieved successfully', type: SupervisorTicketListResponse })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiQuery({ name: 'status', required: false, enum: Object.values(TicketStatus) })
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSupervisorTickets(
    @Query('status') status?: TicketStatus,
    @Query('propertyId') propertyId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    const result = await this.ticketService.getSupervisorTickets(
      supervisorId,
      page || 1,
      limit || 10,
      status,
      propertyId
    );

    return {
      success: true,
      message: 'Supervisor tickets retrieved successfully',
      data: result,
    };
  }

  @Get('technicians/available')
  @ApiOperation({ summary: 'Get available technicians for assignment' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Available technicians retrieved successfully', type: TechnicianListResponse })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiQuery({ name: 'propertyId', required: true, description: 'Property ID to get technicians for' })
  async getAvailableTechnicians(@Query('propertyId') propertyId: string) {
    const result = await this.ticketService.getAvailableTechnicians(propertyId);

    return {
      success: true,
      message: 'Available technicians retrieved successfully',
      data: result,
    };
  }

  @Put(':id/assign-technician')
  @ApiOperation({ summary: 'Assign technician to ticket (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Technician assigned successfully', type: AssignTechnicianResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or technician not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid assignment request' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async assignTechnician(
    @Param('id') ticketId: string,
    @Body() request: AssignTechnicianRequest,
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    const result = await this.ticketService.assignTechnician(ticketId, request, supervisorId);

    return {
      success: true,
      message: 'Technician assigned successfully',
      data: result,
    };
  }

  // Technician Dashboard Endpoints
  @Get('technician')
  @ApiOperation({ summary: 'Get tickets assigned to current technician' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Technician tickets retrieved successfully', type: TechnicianTicketListResponse })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiQuery({ name: 'status', required: false, enum: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_QUOTE_APPROVAL', 'QUOTE_APPROVED', 'QUOTE_DECLINED', 'COMPLETED', 'CANCELLED'] })
  @ApiQuery({ name: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] })
  async getTechnicianTickets(
    @Query() query: TechnicianTicketQueryDto,
    @Request() req?: any,
  ) {
    const technicianId = req.user.userId;
    const result = await this.ticketService.getTechnicianTickets(technicianId, query);

    return {
      success: true,
      message: 'Technician tickets retrieved successfully',
      data: result,
    };
  }

  @Put(':id/status')
  // Throttle - will be implemented when rate limiting is needed (5 requests per minute)
  @ApiOperation({ summary: 'Update ticket status (Technician only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Ticket status updated successfully', type: TicketStatusUpdateResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid status update request' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async updateTicketStatus(
    @Param('id') ticketId: string,
    @Body() request: UpdateTicketStatusRequest,
    @Request() req?: any,
  ) {
    const technicianId = req.user.userId;
    const result = await this.ticketService.updateTicketStatus(ticketId, request, technicianId);

    return {
      success: true,
      message: 'Ticket status updated successfully',
      data: result,
    };
  }

  // Quote Management Endpoints
  @Post(':id/quote')
  // Throttle - will be implemented when rate limiting is needed (10 quote creations per minute)
  @UseGuards(JwtAuthGuard, SupervisorGuard)
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create quote for ticket (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Quote created successfully', type: QuoteResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid quote creation request' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote creation requests' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async createQuote(
    @Param('id') ticketId: string,
    @Body() request: CreateQuoteRequest,
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    const result = await this.ticketService.createQuote(ticketId, request, supervisorId);

    return {
      success: true,
      message: 'Quote created successfully',
      data: result,
    };
  }

  @Get(':id/quote')
  @ApiOperation({ summary: 'Get quote for ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Quote retrieved successfully', type: QuoteResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async getQuote(
    @Param('id') ticketId: string,
    @Request() req?: any,
  ) {
    const userId = req.user.userId;
    const result = await this.ticketService.getQuote(ticketId, userId);

    return {
      success: true,
      message: 'Quote retrieved successfully',
      data: result,
    };
  }

  // Throttle - will be implemented when rate limiting is needed (10 quote approvals per minute)
  @Put(':id/quote/approve')
  @ApiOperation({ summary: 'Approve quote for ticket (Tenant only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Quote approved successfully', type: QuoteDecisionResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid quote approval request' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote approval requests' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async approveQuote(
    @Param('id') ticketId: string,
    @Body() request: ApproveQuoteRequest,
    @Request() req?: any,
  ) {
    const tenantId = req.user.userId;
    const result = await this.quoteDecisionService.approveQuote(ticketId, request, tenantId);

    return {
      success: true,
      message: 'Quote approved successfully',
      data: result,
    };
  }

  // Throttle - will be implemented when rate limiting is needed (10 quote declines per minute)
  @Put(':id/quote/decline')
  @ApiOperation({ summary: 'Decline quote for ticket (Tenant only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Quote declined successfully', type: QuoteDecisionResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or quote not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid quote decline request' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many quote decline requests' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async declineQuote(
    @Param('id') ticketId: string,
    @Body() request: DeclineQuoteRequest,
    @Request() req?: any,
  ) {
    const tenantId = req.user.userId;
    const result = await this.quoteDecisionService.declineQuote(ticketId, request, tenantId);

    return {
      success: true,
      message: 'Quote declined successfully',
      data: result,
    };
  }

  // Video File Management Endpoints
  @Post(':id/media-files')
  @ApiOperation({ summary: 'Add media files to ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Media files added successfully', type: TicketResponse })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid media files' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async addMediaFiles(
    @Param('id') ticketId: string,
    @Body() request: { mediaFileIds: string[] },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const ticket = await this.ticketService.addMediaFilesToTicket(ticketId, request.mediaFileIds, userId);

    return {
      success: true,
      message: 'Media files added successfully',
      data: ticket,
    };
  }

  @Delete(':id/media-files/:mediaFileId')
  @ApiOperation({ summary: 'Remove media file from ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Media file removed successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or media file not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid media file' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  @ApiParam({ name: 'mediaFileId', description: 'Media file ID' })
  async removeMediaFile(
    @Param('id') ticketId: string,
    @Param('mediaFileId') mediaFileId: string,
    @Request() req,
  ) {
    const userId = req.user.userId;
    await this.ticketService.removeMediaFileFromTicket(ticketId, mediaFileId, userId);

    return {
      success: true,
      message: 'Media file removed successfully',
    };
  }

  @Get(':id/videos')
  @ApiOperation({ summary: 'Get all video files for a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Video files retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async getTicketVideos(@Param('id') ticketId: string, @Request() req) {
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

  @Post('validate-video-files')
  @ApiOperation({ summary: 'Validate video files for ticket creation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Video files validated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid video files' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  async validateVideoFiles(
    @Body() request: { mediaFileIds: string[] },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const validation = await this.ticketService.validateVideoFilesForTicket(
      request.mediaFileIds,
      userId,
    );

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

  // Before/After Media Management Endpoints
  @Get(':id/media/before')
  @ApiOperation({ summary: 'Get before media for a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Before media retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async getBeforeMedia(@Param('id') ticketId: string, @Request() req) {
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

  @Get(':id/media/after')
  @ApiOperation({ summary: 'Get after media for a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'After media retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async getAfterMedia(@Param('id') ticketId: string, @Request() req) {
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

  @Get(':id/media/before-after-summary')
  @ApiOperation({ summary: 'Get before/after media summary for a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Before/after media summary retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async getBeforeAfterMediaSummary(@Param('id') ticketId: string, @Request() req) {
    const userId = req.user.userId;
    const summary = await this.ticketService.getBeforeAfterMediaSummary(ticketId, userId);

    return {
      success: true,
      message: 'Before/after media summary retrieved successfully',
      data: summary,
    };
  }

  @Post(':id/media/before/associate')
  @ApiOperation({ summary: 'Associate before media with a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Before media associated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid media files or access denied' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async associateBeforeMedia(
    @Param('id') ticketId: string,
    @Body() request: { mediaFileIds: string[] },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const result = await this.ticketService.associateBeforeAfterMedia(
      ticketId,
      request.mediaFileIds,
      userId,
      'before'
    );

    return {
      success: result.success,
      message: result.success ? 'Before media associated successfully' : 'Failed to associate before media',
      data: {
        mediaFiles: result.mediaFiles,
        errors: result.errors,
      },
    };
  }

  @Post(':id/media/after/associate')
  @ApiOperation({ summary: 'Associate after media with a ticket' })
  @ApiResponse({ status: HttpStatus.OK, description: 'After media associated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid media files or access denied' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async associateAfterMedia(
    @Param('id') ticketId: string,
    @Body() request: { mediaFileIds: string[] },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const result = await this.ticketService.associateBeforeAfterMedia(
      ticketId,
      request.mediaFileIds,
      userId,
      'after'
    );

    return {
      success: result.success,
      message: result.success ? 'After media associated successfully' : 'Failed to associate after media',
      data: {
        mediaFiles: result.mediaFiles,
        errors: result.errors,
      },
    };
  }

  @Put(':id/media/:mediaFileId/metadata')
  @ApiOperation({ summary: 'Update before/after media metadata' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Media metadata updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid metadata or access denied' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or media file not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  @ApiParam({ name: 'mediaFileId', description: 'Media file ID' })
  async updateMediaMetadata(
    @Param('id') ticketId: string,
    @Param('mediaFileId') mediaFileId: string,
    @Body() request: { metadata: any },
    @Request() req,
  ) {
    const userId = req.user.userId;
    const result = await this.ticketService.updateBeforeAfterMediaMetadata(
      ticketId,
      mediaFileId,
      request.metadata,
      userId
    );

    return {
      success: result.success,
      message: result.success ? 'Media metadata updated successfully' : 'Failed to update media metadata',
      data: {
        errors: result.errors,
      },
    };
  }

  @Post(':id/material-requests')
  @ApiOperation({ summary: 'Create material request for a ticket' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Material request created successfully', type: MaterialRequestResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Access denied' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket not found' })
  @ApiParam({ name: 'id', description: 'Ticket ID' })
  async createMaterialRequest(
    @Param('id') ticketId: string,
    @Body() createDto: CreateMaterialRequestDto,
    @Request() req,
  ) {
    const userId = req.user.userId;
    const materialRequest = await this.materialRequestService.createMaterialRequest(
      { ...createDto, ticketId },
      userId
    );

    return {
      success: true,
      message: 'Material request created successfully',
      data: materialRequest,
    };
  }
}