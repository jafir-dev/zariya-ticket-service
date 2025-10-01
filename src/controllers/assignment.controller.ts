import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { AssignmentService } from '../services/assignment.service';
import { TicketAssignment } from '../entities/assignment.entity';
import { AssignmentStatus } from '../entities/assignment.entity';

@ApiTags('assignments')
@Controller('assignments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AssignmentController {
  constructor(private readonly assignmentService: AssignmentService) {}

  @Get('technician')
  @ApiOperation({ summary: 'Get assignments for current technician' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Assignments retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiQuery({ name: 'status', required: false, enum: Object.values(AssignmentStatus) })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getTechnicianAssignments(
    @Query('status') status?: AssignmentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Request() req?: any,
  ) {
    const technicianId = req.user.userId;
    const result = await this.assignmentService.getTechnicianAssignments(
      technicianId,
      status,
      page || 1,
      limit || 10
    );

    return {
      success: true,
      message: 'Assignments retrieved successfully',
      data: {
        assignments: result.assignments,
        pagination: {
          page: page || 1,
          limit: limit || 10,
          total: result.total,
          pages: Math.ceil(result.total / (limit || 10)),
        },
      },
    };
  }

  @Get('technician/history')
  @ApiOperation({ summary: 'Get assignment history for current technician' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Assignment history retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAssignmentHistory(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Request() req?: any,
  ) {
    const technicianId = req.user.userId;
    const result = await this.assignmentService.getAssignmentHistory(
      technicianId,
      page || 1,
      limit || 10
    );

    return {
      success: true,
      message: 'Assignment history retrieved successfully',
      data: result,
    };
  }

  @Put(':id/accept')
  @ApiOperation({ summary: 'Accept assignment (Technician only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Assignment accepted successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Assignment not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot accept assignment' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Assignment ID' })
  async acceptAssignment(@Param('id') assignmentId: string, @Request() req?: any) {
    const technicianId = req.user.userId;
    const assignment = await this.assignmentService.acceptAssignment(assignmentId, technicianId);

    return {
      success: true,
      message: 'Assignment accepted successfully',
      data: assignment,
    };
  }

  @Put(':id/decline')
  @ApiOperation({ summary: 'Decline assignment (Technician only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Assignment declined successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Assignment not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot decline assignment' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Assignment ID' })
  async declineAssignment(
    @Param('id') assignmentId: string,
    @Body() body: { reason?: string },
    @Request() req?: any,
  ) {
    const technicianId = req.user.userId;
    const assignment = await this.assignmentService.declineAssignment(
      assignmentId,
      technicianId,
      body.reason
    );

    return {
      success: true,
      message: 'Assignment declined successfully',
      data: assignment,
    };
  }

  @Post('reassign/:ticketId')
  @ApiOperation({ summary: 'Reassign ticket to different technician (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Ticket reassigned successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or technician not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid reassignment request' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Technician at maximum capacity' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiParam({ name: 'ticketId', description: 'Ticket ID' })
  async reassignTicket(
    @Param('ticketId') ticketId: string,
    @Body() body: { technicianId: string; notes?: string },
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    const assignment = await this.assignmentService.reassignTicket(
      ticketId,
      body.technicianId,
      supervisorId,
      body.notes
    );

    return {
      success: true,
      message: 'Ticket reassigned successfully',
      data: assignment,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel assignment (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Assignment cancelled successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Assignment not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot cancel assignment' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiParam({ name: 'id', description: 'Assignment ID' })
  async cancelAssignment(
    @Param('id') assignmentId: string,
    @Body() body: { reason?: string },
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    await this.assignmentService.cancelAssignment(
      assignmentId,
      supervisorId,
      body.reason
    );

    return {
      success: true,
      message: 'Assignment cancelled successfully',
    };
  }

  @Get('stats/technician')
  @ApiOperation({ summary: 'Get technician assignment statistics' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Statistics retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  async getTechnicianStats(@Request() req?: any) {
    const technicianId = req.user.userId;
    const result = await this.assignmentService.getAssignmentHistory(technicianId, 1, 1000);

    return {
      success: true,
      message: 'Technician statistics retrieved successfully',
      data: result.stats,
    };
  }

  // Vendor Assignment Endpoints
  @Post('vendor')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Assign ticket to vendor (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Ticket assigned to vendor successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Ticket or vendor not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid vendor assignment request' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Vendor at maximum capacity' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  async assignToVendor(
    @Body() body: {
      ticketId: string;
      vendorId: string;
      expectedCompletionDate?: Date;
      quotedPrice?: number;
      notes?: string;
    },
    @Request() req?: any,
  ) {
    const supervisorId = req.user.userId;
    const assignment = await this.assignmentService.assignToVendor(
      body.ticketId,
      body.vendorId,
      supervisorId,
      body.expectedCompletionDate,
      body.quotedPrice,
      body.notes
    );

    return {
      success: true,
      message: 'Ticket assigned to vendor successfully',
      data: assignment,
    };
  }

  @Get('vendor')
  @UseGuards(RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Get assignments for current vendor' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Vendor assignments retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiQuery({ name: 'status', required: false, enum: Object.values(AssignmentStatus) })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getVendorAssignments(
    @Query('status') status?: AssignmentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Request() req?: any,
  ) {
    const vendorId = req.user.userId;
    const result = await this.assignmentService.getVendorAssignments(
      vendorId,
      status,
      page || 1,
      limit || 10
    );

    return {
      success: true,
      message: 'Vendor assignments retrieved successfully',
      data: {
        assignments: result.assignments,
        pagination: {
          page: page || 1,
          limit: limit || 10,
          total: result.total,
          pages: Math.ceil(result.total / (limit || 10)),
        },
      },
    };
  }

  @Put('vendor/:id/accept')
  @UseGuards(RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Accept vendor assignment (Vendor only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Vendor assignment accepted successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Assignment not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot accept assignment' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Assignment ID' })
  async acceptVendorAssignment(@Param('id') assignmentId: string, @Request() req?: any) {
    const vendorId = req.user.userId;
    const assignment = await this.assignmentService.acceptVendorAssignment(assignmentId, vendorId);

    return {
      success: true,
      message: 'Vendor assignment accepted successfully',
      data: assignment,
    };
  }

  @Put('vendor/:id/complete')
  @UseGuards(RolesGuard)
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Complete vendor assignment (Vendor only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Vendor assignment completed successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Assignment not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Cannot complete assignment' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiParam({ name: 'id', description: 'Assignment ID' })
  async completeVendorAssignment(
    @Param('id') assignmentId: string,
    @Body() body: { completionNotes?: string },
    @Request() req?: any,
  ) {
    const vendorId = req.user.userId;
    const assignment = await this.assignmentService.completeVendorAssignment(
      assignmentId,
      vendorId,
      body.completionNotes
    );

    return {
      success: true,
      message: 'Vendor assignment completed successfully',
      data: assignment,
    };
  }

  @Get('vendors/available')
  @UseGuards(RolesGuard)
  @Roles(UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get available vendors for assignment (Supervisor only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Available vendors retrieved successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions' })
  @ApiQuery({ name: 'specialization', required: true, description: 'Vendor specialization' })
  @ApiQuery({ name: 'serviceArea', required: true, description: 'Service area' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getAvailableVendors(
    @Query('specialization') specialization: string,
    @Query('serviceArea') serviceArea: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const result = await this.assignmentService.getAvailableVendors(
      specialization,
      serviceArea,
      limit || 10,
      offset || 0
    );

    return {
      success: true,
      message: 'Available vendors retrieved successfully',
      data: {
        vendors: result.vendors,
        pagination: {
          limit: limit || 10,
          offset: offset || 0,
          total: result.total,
        },
      },
    };
  }
}