import { Controller, Post, Get, Put, Delete, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiQuery } from '@nestjs/swagger';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';
import { VendorRatingService, CreateRatingRequest, RatingResponse, RatingAnalytics, VendorTopResponse } from '../services/vendor-rating.service';
import { RatingSource, RatingCategory, RatingStatus } from '../entities/vendor-rating.entity';

@ApiTags('vendor-ratings')
@Controller('api/vendor-ratings')
@UseGuards(RolesGuard)
@ApiBearerAuth()
export class VendorRatingController {
  constructor(private readonly ratingService: VendorRatingService) {}

  @Post()
  @Roles(UserRole.TENANT, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Create a new vendor rating' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      assignmentId: { type: 'string', example: 'assignment-uuid-123' },
      overallRating: { type: 'number', example: 4.5, minimum: 0, maximum: 5 },
      categoryRatings: {
        type: 'object',
        example: {
          QUALITY: 4.0,
          TIMELINESS: 5.0,
          PROFESSIONALISM: 4.5,
          COMMUNICATION: 4.0,
          VALUE: 4.5
        }
      },
      review: { type: 'string', example: 'Great service, very professional and timely' },
      tags: { type: 'array', items: { type: 'string' }, example: ['punctual', 'professional'] },
      isAnonymous: { type: 'boolean', example: false }
    },
  }})
  @ApiResponse({ status: 201, description: 'Rating created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid rating request' })
  @ApiResponse({ status: 404, description: 'Assignment not found' })
  async createRating(
    @Req() req: any,
    @Body() request: CreateRatingRequest
  ): Promise<RatingResponse> {
    const raterId = req.user.userId;
    return await this.ratingService.createRating(raterId, request);
  }

  @Get('vendor/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get ratings for a specific vendor' })
  @ApiQuery({ name: 'page', required: false, type: 'number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: 'number', example: 10 })
  @ApiQuery({ name: 'source', required: false, enum: RatingSource })
  @ApiQuery({ name: 'status', required: false, enum: RatingStatus })
  @ApiResponse({ status: 200, description: 'Ratings retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  async getVendorRatings(
    @Param('vendorId') vendorId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('source') source?: RatingSource,
    @Query('status') status?: RatingStatus
  ): Promise<{
    success: boolean;
    data?: {
      ratings: RatingResponse[];
      total: number;
      page: number;
      limit: number;
      averageRating: number;
    };
    error?: string;
  }> {
    try {
      const result = await this.ratingService.getVendorRatings(vendorId, { page, limit, source, status });
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('analytics/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get rating analytics for a vendor' })
  @ApiQuery({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' })
  @ApiResponse({ status: 200, description: 'Analytics retrieved successfully' })
  async getVendorAnalytics(
    @Param('vendorId') vendorId: string,
    @Query('period') period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<{
    success: boolean;
    data?: RatingAnalytics;
    error?: string;
  }> {
    try {
      const analytics = await this.ratingService.getVendorAnalytics(vendorId, period);
      return {
        success: true,
        data: analytics,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Put(':ratingId/approve')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Approve a pending rating' })
  @ApiResponse({ status: 200, description: 'Rating approved successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiResponse({ status: 400, description: 'Rating cannot be approved' })
  async approveRating(
    @Param('ratingId') ratingId: string,
    @Req() req: any
  ): Promise<RatingResponse> {
    const approverId = req.user.userId;
    return await this.ratingService.approveRating(ratingId, approverId);
  }

  @Put(':ratingId/reject')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Reject a pending rating' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      reason: { type: 'string', example: 'Rating violates our review guidelines' }
    },
  }})
  @ApiResponse({ status: 200, description: 'Rating rejected successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiResponse({ status: 400, description: 'Rating cannot be rejected' })
  async rejectRating(
    @Param('ratingId') ratingId: string,
    @Req() req: any,
    @Body() body: { reason: string }
  ): Promise<RatingResponse> {
    const approverId = req.user.userId;
    return await this.ratingService.rejectRating(ratingId, approverId, body.reason);
  }

  @Post(':ratingId/respond')
  @Roles(UserRole.VENDOR)
  @ApiOperation({ summary: 'Add vendor response to a rating' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      response: { type: 'string', example: 'Thank you for your feedback. We strive to improve our service.' }
    },
  }})
  @ApiResponse({ status: 200, description: 'Response added successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiResponse({ status: 403, description: 'Not authorized to respond to this rating' })
  async addVendorResponse(
    @Param('ratingId') ratingId: string,
    @Req() req: any,
    @Body() body: { response: string }
  ): Promise<RatingResponse> {
    const vendorId = req.user.userId;
    return await this.ratingService.addVendorResponse(ratingId, vendorId, body.response);
  }

  @Post(':ratingId/flag')
  @Roles(UserRole.TENANT, UserRole.SUPERVISOR, UserRole.FMC_HEAD, UserRole.VENDOR)
  @ApiOperation({ summary: 'Flag a rating for review' })
  @ApiBody({ schema: {
    type: 'object',
    properties: {
      reason: { type: 'string', example: 'This review contains inappropriate language' },
      flagType: { type: 'string', enum: ['INAPPROPRIATE', 'SPAM', 'FAKE', 'HARASSMENT', 'OTHER'], example: 'INAPPROPRIATE' }
    },
  }})
  @ApiResponse({ status: 201, description: 'Rating flagged successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiResponse({ status: 400, description: 'Invalid flag request' })
  async flagRating(
    @Param('ratingId') ratingId: string,
    @Req() req: any,
    @Body() body: { reason: string; flagType: string }
  ): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      const flaggedBy = req.user.userId;
      await this.ratingService.flagRating(ratingId, flaggedBy, body.reason, body.flagType);
      return {
        success: true,
        message: 'Rating flagged for review',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('pending/approval')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get ratings pending approval' })
  @ApiQuery({ name: 'page', required: false, type: 'number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: 'number', example: 20 })
  @ApiResponse({ status: 200, description: 'Pending ratings retrieved successfully' })
  async getPendingRatings(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ): Promise<{
    success: boolean;
    data?: {
      ratings: RatingResponse[];
      total: number;
      page: number;
      limit: number;
    };
    error?: string;
  }> {
    try {
      const result = await this.ratingService.getPendingRatings(page, limit);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('top/vendors')
  @Roles(UserRole.TENANT, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get top-rated vendors' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', example: 10 })
  @ApiQuery({ name: 'category', required: false, enum: RatingCategory })
  @ApiQuery({ name: 'minRatings', required: false, type: 'number', example: 5 })
  @ApiResponse({ status: 200, description: 'Top vendors retrieved successfully' })
  async getTopVendors(
    @Query('limit') limit: number = 10,
    @Query('category') category?: RatingCategory,
    @Query('minRatings') minRatings: number = 5
  ): Promise<{
    success: boolean;
    data?: VendorTopResponse[];
    error?: string;
  }> {
    try {
      const topVendors = await this.ratingService.getTopVendors(limit, category, minRatings);
      return {
        success: true,
        data: topVendors,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('trending/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get rating trends for a vendor' })
  @ApiQuery({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' })
  @ApiResponse({ status: 200, description: 'Rating trends retrieved successfully' })
  async getRatingTrends(
    @Param('vendorId') vendorId: string,
    @Query('period') period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<{
    success: boolean;
    data?: {
      overallTrend: number;
      categoryTrends: Record<RatingCategory, number>;
      weeklyData: Array<{
        week: string;
        rating: number;
        count: number;
      }>;
      summary: {
        improving: boolean;
        totalChange: number;
        averageChange: number;
      };
    };
    error?: string;
  }> {
    try {
      const trends = await this.ratingService.getRatingTrends(vendorId, period);
      return {
        success: true,
        data: trends,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('summary/:vendorId')
  @Roles(UserRole.TENANT, UserRole.VENDOR, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get vendor rating summary' })
  @ApiResponse({ status: 200, description: 'Rating summary retrieved successfully' })
  async getVendorRatingSummary(@Param('vendorId') vendorId: string): Promise<{
    success: boolean;
    data?: {
      averageRating: number;
      totalRatings: number;
      distribution: Record<string, number>;
      topCategories: Array<{
        category: RatingCategory;
        average: number;
      }>;
      recentTrend: 'improving' | 'declining' | 'stable';
    };
    error?: string;
  }> {
    try {
      const summary = await this.ratingService.getVendorRatingSummary(vendorId);
      return {
        success: true,
        data: summary,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Delete(':ratingId')
  @Roles(UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Delete a rating (admin only)' })
  @ApiResponse({ status: 200, description: 'Rating deleted successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  async deleteRating(@Param('ratingId') ratingId: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      await this.ratingService.deleteRating(ratingId);
      return {
        success: true,
        message: 'Rating deleted successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Post('helpful/:ratingId')
  @Roles(UserRole.TENANT, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Mark a rating as helpful' })
  @ApiResponse({ status: 200, description: 'Rating marked as helpful' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  async markRatingHelpful(@Param('ratingId') ratingId: string): Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }> {
    try {
      await this.ratingService.markRatingHelpful(ratingId);
      return {
        success: true,
        message: 'Rating marked as helpful',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('admin/dashboard')
  @Roles(UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Get admin rating dashboard' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully' })
  async getAdminDashboard(): Promise<{
    success: boolean;
    data?: {
      totalRatings: number;
      pendingApproval: number;
      flaggedRatings: number;
      averageSystemRating: number;
      topPerformers: VendorTopResponse[];
      recentActivity: Array<{
        id: string;
        action: string;
        timestamp: Date;
        details: string;
      }>;
    };
    error?: string;
  }> {
    try {
      const dashboard = await this.ratingService.getAdminDashboard();
      return {
        success: true,
        data: dashboard,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('export/:vendorId')
  @Roles(UserRole.VENDOR, UserRole.SUPERVISOR, UserRole.FMC_HEAD)
  @ApiOperation({ summary: 'Export vendor ratings data' })
  @ApiQuery({ name: 'format', required: false, enum: ['csv', 'json'], example: 'csv' })
  @ApiQuery({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' })
  @ApiResponse({ status: 200, description: 'Ratings data exported successfully' })
  async exportRatings(
    @Param('vendorId') vendorId: string,
    @Query('format') format: 'csv' | 'json' = 'csv',
    @Query('period') period: 'week' | 'month' | 'quarter' | 'year' = 'month'
  ): Promise<{
    success: boolean;
    data?: {
      format: string;
      content: string;
      filename: string;
    };
    error?: string;
  }> {
    try {
      const exportData = await this.ratingService.exportRatings(vendorId, format, period);
      return {
        success: true,
        data: exportData,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}