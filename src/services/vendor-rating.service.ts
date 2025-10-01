import { Injectable, Logger, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';

import { VendorRating, RatingSource, RatingCategory, RatingStatus } from '../entities/vendor-rating.entity';
import { VendorRatingFlag } from '../entities/vendor-rating.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile, VendorStatus } from '../entities/vendor-profile.entity';
import { User } from '../entities/user.entity';
import { AssignmentStatus } from '../entities/assignment.entity';

export interface CreateRatingRequest {
  assignmentId: string;
  overallRating: number;
  categoryRatings?: {
    [key in RatingCategory]?: number;
  };
  review?: string;
  tags?: string[];
  isAnonymous?: boolean;
  metadata?: any;
}

export interface RatingResponse {
  success: boolean;
  data?: VendorRating;
  error?: string;
  message?: string;
}

export interface RatingAnalytics {
  vendorId: string;
  totalRatings: number;
  averageRating: number;
  categoryAverages: {
    [key in RatingCategory]?: number;
  };
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  trendData: Array<{
    period: string;
    rating: number;
    count: number;
  }>;
  topTags: Array<{
    tag: string;
    count: number;
  }>;
  responseRate: number;
  averageResponseTime: number;
}

export interface ReviewSummary {
  totalReviews: number;
  averageRating: number;
  recommendedPercentage: number;
  recentReviews: VendorRating[];
  commonProspects: string[];
  commonComplaints: string[];
}

@Injectable()
export class VendorRatingService {
  private readonly logger = new Logger(VendorRatingService.name);

  constructor(
    @InjectRepository(VendorRating)
    private readonly ratingRepository: Repository<VendorRating>,
    @InjectRepository(VendorRatingFlag)
    private readonly flagRepository: Repository<VendorRatingFlag>,
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(VendorProfile)
    private readonly vendorRepository: Repository<VendorProfile>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createRating(raterId: string, request: CreateRatingRequest): Promise<RatingResponse> {
    try {
      // Validate rating request
      if (!this.validateRatingRequest(request)) {
        throw new BadRequestException('Invalid rating request data');
      }

      // Get assignment details
      const assignment = await this.assignmentRepository.findOne({
        where: { id: request.assignmentId },
        relations: ['vendor', 'ticket'],
      });

      if (!assignment) {
        throw new NotFoundException('Assignment not found');
      }

      // Check if assignment is completed
      if (assignment.status !== AssignmentStatus.VENDOR_COMPLETED) {
        throw new BadRequestException('Assignment must be completed before rating can be submitted');
      }

      // Check if user is allowed to rate this assignment
      if (!this.canUserRateAssignment(raterId, assignment)) {
        throw new BadRequestException('User is not authorized to rate this assignment');
      }

      // Check if user already rated this assignment
      const existingRating = await this.ratingRepository.findOne({
        where: {
          assignmentId: request.assignmentId,
          raterId,
        },
      });

      if (existingRating) {
        throw new ConflictException('User has already rated this assignment');
      }

      // Determine rating source
      const source = this.determineRatingSource(raterId, assignment);

      // Create rating
      const rating = this.ratingRepository.create({
        vendorId: assignment.vendorId,
        assignmentId: request.assignmentId,
        raterId,
        source,
        overallRating: request.overallRating,
        categoryRatings: request.categoryRatings || {},
        review: request.review,
        tags: request.tags || [],
        status: RatingStatus.PENDING,
        metadata: {
          ...request.metadata,
          completionTime: this.calculateCompletionTime(assignment),
          responseTime: this.calculateResponseTime(assignment),
        },
        isAnonymous: request.isAnonymous || false,
      });

      const savedRating = await this.ratingRepository.save(rating);

      // Update vendor's average rating
      await this.updateVendorAverageRating(assignment.vendorId);

      this.logger.log(`Rating created for assignment ${request.assignmentId} by user ${raterId}`);

      return {
        success: true,
        data: savedRating,
        message: 'Rating submitted successfully and pending review',
      };
    } catch (error) {
      this.logger.error('Failed to create rating:', error);
      return {
        success: false,
        error: error.message || 'Failed to create rating',
      };
    }
  }

  private validateRatingRequest(request: CreateRatingRequest): boolean {
    return (
      request.assignmentId &&
      request.overallRating >= 1 &&
      request.overallRating <= 5 &&
      (!request.categoryRatings || this.validateCategoryRatings(request.categoryRatings)) &&
      (!request.review || request.review.length <= 2000) &&
      (!request.tags || request.tags.length <= 10)
    );
  }

  private validateCategoryRatings(categoryRatings: any): boolean {
    if (!categoryRatings) return true;

    for (const [category, rating] of Object.entries(categoryRatings)) {
      if (!Object.values(RatingCategory).includes(category as RatingCategory)) {
        return false;
      }
      if (typeof rating !== 'number' || rating < 1 || rating > 5) {
        return false;
      }
    }

    return true;
  }

  private canUserRateAssignment(userId: string, assignment: TicketAssignment): boolean {
    // Tenant who created the ticket can rate
    if (assignment.ticket.creatorId === userId) {
      return true;
    }

    // Supervisor who assigned the work can rate
    if (assignment.supervisorId === userId) {
      return true;
    }

    return false;
  }

  private determineRatingSource(userId: string, assignment: TicketAssignment): RatingSource {
    if (assignment.ticket.creatorId === userId) {
      return RatingSource.TENANT;
    }
    if (assignment.supervisorId === userId) {
      return RatingSource.SUPERVISOR;
    }
    return RatingSource.SYSTEM;
  }

  private calculateCompletionTime(assignment: TicketAssignment): number {
    if (!assignment.createdAt || !assignment.updatedAt) {
      return 0;
    }

    return (assignment.updatedAt.getTime() - assignment.createdAt.getTime()) / (1000 * 60 * 60); // Convert to hours
  }

  private calculateResponseTime(assignment: TicketAssignment): number {
    // This would need to be calculated based on when the assignment was accepted
    // For now, return a placeholder
    return 0;
  }

  async getVendorRatings(
    vendorId: string,
    filters?: {
      status?: RatingStatus;
      source?: RatingSource;
      minRating?: number;
      maxRating?: number;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      offset?: number;
    }
  ): Promise<{ ratings: VendorRating[]; total: number }> {
    try {
      const queryBuilder = this.ratingRepository
        .createQueryBuilder('rating')
        .leftJoinAndSelect('rating.rater', 'rater')
        .leftJoinAndSelect('rating.assignment', 'assignment')
        .leftJoinAndSelect('assignment.ticket', 'ticket')
        .where('rating.vendorId = :vendorId', { vendorId });

      if (filters) {
        if (filters.status) {
          queryBuilder.andWhere('rating.status = :status', { status: filters.status });
        }
        if (filters.source) {
          queryBuilder.andWhere('rating.source = :source', { source: filters.source });
        }
        if (filters.minRating) {
          queryBuilder.andWhere('rating.overallRating >= :minRating', { minRating: filters.minRating });
        }
        if (filters.maxRating) {
          queryBuilder.andWhere('rating.overallRating <= :maxRating', { maxRating: filters.maxRating });
        }
        if (filters.startDate) {
          queryBuilder.andWhere('rating.createdAt >= :startDate', { startDate: filters.startDate });
        }
        if (filters.endDate) {
          queryBuilder.andWhere('rating.createdAt <= :endDate', { endDate: filters.endDate });
        }
      }

      queryBuilder.orderBy('rating.createdAt', 'DESC');

      if (filters?.limit) {
        queryBuilder.limit(filters.limit);
      }
      if (filters?.offset) {
        queryBuilder.offset(filters.offset);
      }

      const [ratings, total] = await queryBuilder.getManyAndCount();

      return { ratings, total };
    } catch (error) {
      this.logger.error('Failed to get vendor ratings:', error);
      throw error;
    }
  }

  async getVendorRatingAnalytics(vendorId: string, period: 'month' | 'quarter' | 'year' = 'month'): Promise<RatingAnalytics> {
    try {
      const allRatings = await this.ratingRepository.find({
        where: {
          vendorId,
          status: RatingStatus.APPROVED,
        },
      });

      const totalRatings = allRatings.length;
      const averageRating = totalRatings > 0
        ? allRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalRatings
        : 0;

      // Calculate category averages
      const categoryAverages: { [key in RatingCategory]?: number } = {};
      const categoryTotals: { [key in RatingCategory]?: { sum: number; count: number } } = {};

      allRatings.forEach(rating => {
        if (rating.categoryRatings) {
          Object.entries(rating.categoryRatings).forEach(([category, value]) => {
            if (!categoryTotals[category as RatingCategory]) {
              categoryTotals[category as RatingCategory] = { sum: 0, count: 0 };
            }
            categoryTotals[category as RatingCategory]!.sum += value;
            categoryTotals[category as RatingCategory]!.count += 1;
          });
        }
      });

      Object.entries(categoryTotals).forEach(([category, totals]) => {
        categoryAverages[category as RatingCategory] = totals.sum / totals.count;
      });

      // Calculate rating distribution
      const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      allRatings.forEach(rating => {
        const roundedRating = Math.round(rating.overallRating);
        if (roundedRating >= 1 && roundedRating <= 5) {
          ratingDistribution[roundedRating as keyof typeof ratingDistribution]++;
        }
      });

      // Calculate trend data
      const trendData = await this.calculateRatingTrend(vendorId, period);

      // Extract top tags
      const tagCounts = new Map<string, number>();
      allRatings.forEach(rating => {
        if (rating.tags) {
          rating.tags.forEach(tag => {
            tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
          });
        }
      });

      const topTags = Array.from(tagCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));

      // Calculate response rate and average response time
      const respondedRatings = allRatings.filter(r => r.responseFromVendor);
      const responseRate = totalRatings > 0 ? (respondedRatings.length / totalRatings) * 100 : 0;

      const averageResponseTime = respondedRatings.length > 0
        ? respondedRatings.reduce((sum, r) => {
            if (r.responseDate && r.createdAt) {
              return sum + (r.responseDate.getTime() - r.createdAt.getTime()) / (1000 * 60 * 60 * 24); // days
            }
            return sum;
          }, 0) / respondedRatings.length
        : 0;

      return {
        vendorId,
        totalRatings,
        averageRating,
        categoryAverages,
        ratingDistribution,
        trendData,
        topTags,
        responseRate,
        averageResponseTime,
      };
    } catch (error) {
      this.logger.error('Failed to get vendor rating analytics:', error);
      throw error;
    }
  }

  private async calculateRatingTrend(
    vendorId: string,
    period: 'month' | 'quarter' | 'year'
  ): Promise<Array<{ period: string; rating: number; count: number }>> {
    const now = new Date();
    let startDate: Date;
    let groupBy: string;

    switch (period) {
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1); // Last 12 months
        groupBy = 'month';
        break;
      case 'quarter':
        startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1); // Last 12 months
        groupBy = 'quarter';
        break;
      case 'year':
        startDate = new Date(now.getFullYear() - 4, 0, 1); // Last 5 years
        groupBy = 'year';
        break;
    }

    const ratings = await this.ratingRepository.find({
      where: {
        vendorId,
        status: RatingStatus.APPROVED,
        createdAt: Between(startDate, now),
      },
      order: { createdAt: 'ASC' },
    });

    // Group ratings by period
    const periodGroups = new Map<string, { ratings: number[]; count: number }>();

    ratings.forEach(rating => {
      const periodKey = this.getPeriodKey(rating.createdAt, groupBy);
      if (!periodGroups.has(periodKey)) {
        periodGroups.set(periodKey, { ratings: [], count: 0 });
      }
      const group = periodGroups.get(periodKey)!;
      group.ratings.push(rating.overallRating);
      group.count++;
    });

    return Array.from(periodGroups.entries()).map(([period, group]) => ({
      period,
      rating: group.ratings.reduce((sum, r) => sum + r, 0) / group.ratings.length,
      count: group.count,
    }));
  }

  private getPeriodKey(date: Date, groupBy: string): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    switch (groupBy) {
      case 'month':
        return `${year}-${month}`;
      case 'quarter':
        const quarter = Math.floor(date.getMonth() / 3) + 1;
        return `${year}-Q${quarter}`;
      case 'year':
        return String(year);
      default:
        return `${year}-${month}`;
    }
  }

  async updateVendorAverageRating(vendorId: string): Promise<void> {
    try {
      const approvedRatings = await this.ratingRepository.find({
        where: {
          vendorId,
          status: RatingStatus.APPROVED,
        },
      });

      const totalRatings = approvedRatings.length;
      const averageRating = totalRatings > 0
        ? approvedRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalRatings
        : 0;

      await this.vendorRepository.update(vendorId, {
        averageRating: Math.round(averageRating * 100) / 100, // Round to 2 decimal places
        completedAssignments: totalRatings, // Update this field as well
      });

      this.logger.debug(`Updated vendor ${vendorId} average rating to ${averageRating}`);
    } catch (error) {
      this.logger.error(`Failed to update vendor average rating for ${vendorId}:`, error);
    }
  }

  async approveRating(ratingId: string, approverId: string): Promise<RatingResponse> {
    try {
      const rating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      if (!rating) {
        throw new NotFoundException('Rating not found');
      }

      if (rating.status !== RatingStatus.PENDING) {
        throw new BadRequestException('Rating is not pending approval');
      }

      await this.ratingRepository.update(ratingId, {
        status: RatingStatus.APPROVED,
        isVerified: true,
        verifiedBy: approverId,
        verifiedAt: new Date(),
      });

      // Update vendor average rating
      await this.updateVendorAverageRating(rating.vendorId);

      const updatedRating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      return {
        success: true,
        data: updatedRating,
        message: 'Rating approved successfully',
      };
    } catch (error) {
      this.logger.error('Failed to approve rating:', error);
      return {
        success: false,
        error: error.message || 'Failed to approve rating',
      };
    }
  }

  async rejectRating(ratingId: string, approverId: string, reason: string): Promise<RatingResponse> {
    try {
      const rating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      if (!rating) {
        throw new NotFoundException('Rating not found');
      }

      if (rating.status !== RatingStatus.PENDING) {
        throw new BadRequestException('Rating is not pending approval');
      }

      await this.ratingRepository.update(ratingId, {
        status: RatingStatus.REJECTED,
        isVerified: true,
        verifiedBy: approverId,
        verifiedAt: new Date(),
      });

      const updatedRating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      return {
        success: true,
        data: updatedRating,
        message: 'Rating rejected successfully',
      };
    } catch (error) {
      this.logger.error('Failed to reject rating:', error);
      return {
        success: false,
        error: error.message || 'Failed to reject rating',
      };
    }
  }

  async flagRating(
    ratingId: string,
    flaggedBy: string,
    reason: string,
    flagType: string = 'OTHER'
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const rating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      if (!rating) {
        throw new NotFoundException('Rating not found');
      }

      const flag = this.flagRepository.create({
        ratingId,
        flaggedBy,
        reason,
        flagType,
      });

      await this.flagRepository.save(flag);

      // Update rating report count and potentially flag it
      const reportCount = await this.flagRepository.count({
        where: { ratingId, isResolved: false },
      });

      if (reportCount >= 3) {
        await this.ratingRepository.update(ratingId, {
          status: RatingStatus.FLAGGED,
          reportCount,
        });
      }

      return {
        success: true,
        message: 'Rating flagged successfully',
      };
    } catch (error) {
      this.logger.error('Failed to flag rating:', error);
      return {
        success: false,
        message: error.message || 'Failed to flag rating',
      };
    }
  }

  async respondToRating(
    ratingId: string,
    vendorId: string,
    response: string
  ): Promise<RatingResponse> {
    try {
      const rating = await this.ratingRepository.findOne({
        where: { id: ratingId, vendorId },
      });

      if (!rating) {
        throw new NotFoundException('Rating not found or unauthorized');
      }

      await this.ratingRepository.update(ratingId, {
        responseFromVendor: response,
        responseDate: new Date(),
      });

      const updatedRating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      return {
        success: true,
        data: updatedRating,
        message: 'Response submitted successfully',
      };
    } catch (error) {
      this.logger.error('Failed to respond to rating:', error);
      return {
        success: false,
        error: error.message || 'Failed to respond to rating',
      };
    }
  }

  async markRatingAsHelpful(ratingId: string, userId: string): Promise<{ success: boolean; helpfulCount: number }> {
    try {
      // In a real implementation, this would track which users found it helpful
      // For now, just increment the count
      await this.ratingRepository.increment({ id: ratingId }, 'helpfulCount', 1);

      const rating = await this.ratingRepository.findOne({
        where: { id: ratingId },
      });

      return {
        success: true,
        helpfulCount: rating?.helpfulCount || 0,
      };
    } catch (error) {
      this.logger.error('Failed to mark rating as helpful:', error);
      return {
        success: false,
        helpfulCount: 0,
      };
    }
  }

  async getPendingRatings(filters?: { limit?: number; offset?: number }): Promise<{ ratings: VendorRating[]; total: number }> {
    try {
      const queryBuilder = this.ratingRepository
        .createQueryBuilder('rating')
        .leftJoinAndSelect('rating.rater', 'rater')
        .leftJoinAndSelect('rating.vendor', 'vendor')
        .leftJoinAndSelect('rating.assignment', 'assignment')
        .where('rating.status = :status', { status: RatingStatus.PENDING })
        .orderBy('rating.createdAt', 'ASC');

      if (filters?.limit) {
        queryBuilder.limit(filters.limit);
      }
      if (filters?.offset) {
        queryBuilder.offset(filters.offset);
      }

      const [ratings, total] = await queryBuilder.getManyAndCount();

      return { ratings, total };
    } catch (error) {
      this.logger.error('Failed to get pending ratings:', error);
      throw error;
    }
  }

  async getTopRatedVendors(limit: number = 10, specialization?: string): Promise<Array<{
    vendor: VendorProfile;
    averageRating: number;
    totalRatings: number;
  }>> {
    try {
      const queryBuilder = this.vendorRepository
        .createQueryBuilder('vendor')
        .leftJoin('vendor.ratings', 'rating')
        .select([
          'vendor',
          'AVG(rating.overallRating) as averageRating',
          'COUNT(rating.id) as totalRatings',
        ])
        .where('vendor.approvalStatus = :status', { status: 'APPROVED' })
        .andWhere('rating.status = :ratingStatus', { ratingStatus: RatingStatus.APPROVED })
        .groupBy('vendor.id')
        .having('COUNT(rating.id) >= :minRatings', { minRatings: 5 }) // Minimum 5 ratings
        .orderBy('averageRating', 'DESC')
        .limit(limit);

      if (specialization) {
        queryBuilder.andWhere(':specialization = ANY(vendor.specializations)', { specialization });
      }

      const results = await queryBuilder.getRawMany();

      return results.map(result => ({
        vendor: result.vendor,
        averageRating: parseFloat(result.averageRating),
        totalRatings: parseInt(result.totalRatings),
      }));
    } catch (error) {
      this.logger.error('Failed to get top rated vendors:', error);
      throw error;
    }
  }

  async getReviewSummary(vendorId: string): Promise<ReviewSummary> {
    try {
      const approvedRatings = await this.ratingRepository.find({
        where: {
          vendorId,
          status: RatingStatus.APPROVED,
        },
        order: { createdAt: 'DESC' },
        take: 50, // Last 50 reviews for analysis
      });

      const totalReviews = approvedRatings.length;
      const averageRating = totalReviews > 0
        ? approvedRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalReviews
        : 0;

      const recommendedCount = approvedRatings.filter(r => r.overallRating >= 4).length;
      const recommendedPercentage = totalReviews > 0 ? (recommendedCount / totalReviews) * 100 : 0;

      // Extract common prospects (positive reviews)
      const positiveReviews = approvedRatings.filter(r => r.overallRating >= 4 && r.review);
      const positiveWords = positiveReviews.flatMap(r => r.review?.toLowerCase().split(/\s+/) || []);
      const commonProspects = this.extractCommonPhrases(positiveWords, ['professional', 'timely', 'quality', 'excellent', 'recommend']);

      // Extract common complaints (negative reviews)
      const negativeReviews = approvedRatings.filter(r => r.overallRating <= 2 && r.review);
      const negativeWords = negativeReviews.flatMap(r => r.review?.toLowerCase().split(/\s+/) || []);
      const commonComplaints = this.extractCommonPhrases(negativeWords, ['late', 'unprofessional', 'poor', 'expensive', 'rude']);

      return {
        totalReviews,
        averageRating,
        recommendedPercentage,
        recentReviews: approvedRatings.slice(0, 10), // Last 10 reviews
        commonProspects,
        commonComplaints,
      };
    } catch (error) {
      this.logger.error('Failed to get review summary:', error);
      throw error;
    }
  }

  private extractCommonPhrases(words: string[], commonTerms: string[]): string[] {
    const wordCounts = new Map<string, number>();

    words.forEach(word => {
      if (commonTerms.some(term => word.includes(term))) {
        wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      }
    });

    return Array.from(wordCounts.entries())
      .filter(([, count]) => count >= 2) // At least 2 occurrences
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async updateAllVendorRatings(): Promise<void> {
    try {
      const vendors = await this.vendorRepository.find({
        where: { status: VendorStatus.APPROVED },
      });

      this.logger.log(`Updating ratings for ${vendors.length} vendors`);

      for (const vendor of vendors) {
        try {
          await this.updateVendorAverageRating(vendor.userId);
        } catch (error) {
          this.logger.error(`Failed to update rating for vendor ${vendor.userId}:`, error);
        }
      }

      this.logger.log('Vendor rating update completed');
    } catch (error) {
      this.logger.error('Failed to update all vendor ratings:', error);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async processRatingAnalytics(): Promise<void> {
    try {
      // Process rating analytics and update vendor performance metrics
      this.logger.debug('Processing rating analytics...');

      // This would integrate with analytics services
      // TODO: Implement actual analytics processing
    } catch (error) {
      this.logger.error('Failed to process rating analytics:', error);
    }
  }
}