import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Request,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { DashboardService, FMCDashboardResponse, PropertyDashboardResponse } from '../services/dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get('fmc')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get FMC Head portfolio dashboard' })
  @ApiResponse({ status: 200, description: 'FMC dashboard data retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'FMC not found' })
  @ApiQuery({ name: 'fmcId', required: false, description: 'FMC ID (optional, will use from user profile if not provided)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter by start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter by end date (YYYY-MM-DD)' })
  async getFMCDashboard(
    @Request() req,
    @Query('fmcId') fmcId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<FMCDashboardResponse> {
    this.logger.log(`FMC dashboard request by user ${req.user.id}`);

    // Use FMC ID from query or extract from user profile
    const targetFmcId = fmcId || req.user.fmcId;

    if (!targetFmcId) {
      throw new NotFoundException('FMC ID not found. Please provide fmcId parameter or ensure user profile has FMC association.');
    }

    return this.dashboardService.getFMCDashboard(targetFmcId, req.user);
  }

  @Get('properties/:propertyId')
  @Roles(UserRole.FMC_HEAD, UserRole.BUILDING_OWNER)
  @ApiOperation({ summary: 'Get property-specific dashboard' })
  @ApiResponse({ status: 200, description: 'Property dashboard data retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter by start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter by end date (YYYY-MM-DD)' })
  async getPropertyDashboard(
    @Param('propertyId') propertyId: string,
    @Request() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<PropertyDashboardResponse> {
    this.logger.log(`Property dashboard request for property ${propertyId} by user ${req.user.id}`);

    // Note: Date filtering would be implemented in the service methods
    // For now, we pass the request through and the service handles basic caching

    return this.dashboardService.getPropertyDashboard(propertyId, req.user);
  }

  @Get('fmc/refresh')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Refresh FMC dashboard cache' })
  @ApiResponse({ status: 200, description: 'Dashboard cache refreshed successfully' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async refreshFMCDashboard(
    @Request() req,
    @Query('fmcId') fmcId?: string,
  ): Promise<{ message: string; fmcId: string }> {
    this.logger.log(`FMC dashboard refresh request by user ${req.user.id}`);

    const targetFmcId = fmcId || req.user.fmcId;

    if (!targetFmcId) {
      throw new NotFoundException('FMC ID not found. Please provide fmcId parameter or ensure user profile has FMC association.');
    }

    await this.dashboardService.clearDashboardCache(targetFmcId);

    return {
      message: 'FMC dashboard cache refreshed successfully',
      fmcId: targetFmcId,
    };
  }

  @Get('properties/:propertyId/refresh')
  @Roles(UserRole.FMC_HEAD, UserRole.BUILDING_OWNER)
  @ApiOperation({ summary: 'Refresh property dashboard cache' })
  @ApiResponse({ status: 200, description: 'Property dashboard cache refreshed successfully' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async refreshPropertyDashboard(
    @Param('propertyId') propertyId: string,
    @Request() req,
  ): Promise<{ message: string; propertyId: string }> {
    this.logger.log(`Property dashboard refresh request for property ${propertyId} by user ${req.user.id}`);

    await this.dashboardService.clearDashboardCache(undefined, propertyId);

    return {
      message: 'Property dashboard cache refreshed successfully',
      propertyId,
    };
  }
}