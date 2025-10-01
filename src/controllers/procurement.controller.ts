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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { Roles } from '../decorators/roles.decorator';
import { RolesGuard } from '../guards/roles.guard';
import { User, UserRole } from '../entities/user.entity';
import { MaterialRequestService } from '../services/material-request.service';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { UpdateMaterialRequestStatusDto } from '../dto/update-material-request-status.dto';
import { MaterialRequestQueryDto } from '../dto/material-request-query.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';

@ApiTags('procurement')
@ApiBearerAuth()
@Controller('procurement')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PROCUREMENT, UserRole.SUPERVISOR, UserRole.TECHNICIAN)
export class ProcurementController {
  constructor(private readonly materialRequestService: MaterialRequestService) {}

  @Get('requests')
  @ApiOperation({ summary: 'Get material requests with filtering and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Material requests retrieved successfully',
    type: 'object',
  })
  async getMaterialRequests(
    @Query() queryDto: MaterialRequestQueryDto,
    @Request() req: { user: User },
  ) {
    return this.materialRequestService.getMaterialRequests(queryDto, req.user);
  }

  @Get('requests/:id')
  @ApiOperation({ summary: 'Get material request by ID' })
  @ApiResponse({
    status: 200,
    description: 'Material request retrieved successfully',
    type: MaterialRequestResponseDto,
  })
  async getMaterialRequestById(
    @Param('id') id: string,
    @Request() req: { user: User },
  ) {
    return this.materialRequestService.getMaterialRequestById(id, req.user);
  }

  @Get('requests/stats')
  @ApiOperation({ summary: 'Get material request statistics' })
  @ApiResponse({
    status: 200,
    description: 'Material request statistics retrieved successfully',
  })
  async getMaterialRequestStats(@Request() req: { user: User }) {
    return this.materialRequestService.getMaterialRequestStats(req.user);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get procurement dashboard data' })
  @ApiResponse({
    status: 200,
    description: 'Procurement dashboard data retrieved successfully',
  })
  async getDashboardData(@Request() req: { user: User }) {
    const [stats, recentRequests, urgentRequests] = await Promise.all([
      this.materialRequestService.getMaterialRequestStats(req.user),
      this.materialRequestService.getMaterialRequests({ limit: 10 }, req.user),
      this.materialRequestService.getUrgentRequests(req.user),
    ]);

    return {
      stats,
      recentRequests: recentRequests.requests,
      urgentRequests,
    };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get procurement analytics data' })
  @ApiResponse({
    status: 200,
    description: 'Procurement analytics data retrieved successfully',
  })
  async getAnalytics(@Request() req: { user: User }) {
    return this.materialRequestService.getProcurementAnalytics(req.user);
  }

  @Post('requests')
  @ApiOperation({ summary: 'Create new material request' })
  @ApiResponse({
    status: 201,
    description: 'Material request created successfully',
    type: MaterialRequestResponseDto,
  })
  @HttpCode(HttpStatus.CREATED)
  async createMaterialRequest(
    @Body() createDto: CreateMaterialRequestDto,
    @Request() req: { user: User },
  ) {
    return this.materialRequestService.createMaterialRequest(createDto, req.user.id);
  }

  @Put('requests/:id/status')
  @ApiOperation({ summary: 'Update material request status' })
  @ApiResponse({
    status: 200,
    description: 'Material request status updated successfully',
    type: MaterialRequestResponseDto,
  })
  @Roles(UserRole.PROCUREMENT)
  async updateMaterialRequestStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateMaterialRequestStatusDto,
    @Request() req: { user: User },
  ) {
    return this.materialRequestService.updateMaterialRequestStatus(id, updateDto, req.user);
  }

  @Delete('requests/:id')
  @ApiOperation({ summary: 'Delete material request' })
  @ApiResponse({
    status: 200,
    description: 'Material request deleted successfully',
  })
  @HttpCode(HttpStatus.OK)
  async deleteMaterialRequest(
    @Param('id') id: string,
    @Request() req: { user: User },
  ) {
    await this.materialRequestService.deleteMaterialRequest(id, req.user);
    return { message: 'Material request deleted successfully' };
  }

  @Get('tickets/:ticketId/requests')
  @ApiOperation({ summary: 'Get material requests for a specific ticket' })
  @ApiResponse({
    status: 200,
    description: 'Material requests retrieved successfully',
    type: [MaterialRequestResponseDto],
  })
  async getMaterialRequestsByTicketId(@Param('ticketId') ticketId: string) {
    return this.materialRequestService.getMaterialRequestsByTicketId(ticketId);
  }
}