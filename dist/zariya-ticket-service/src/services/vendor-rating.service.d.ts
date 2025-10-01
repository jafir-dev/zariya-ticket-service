import { Repository } from 'typeorm';
import { VendorRating, RatingSource, RatingCategory, RatingStatus } from '../entities/vendor-rating.entity';
import { VendorRatingFlag } from '../entities/vendor-rating.entity';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
import { User } from '../entities/user.entity';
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
export declare class VendorRatingService {
    private readonly ratingRepository;
    private readonly flagRepository;
    private readonly assignmentRepository;
    private readonly vendorRepository;
    private readonly userRepository;
    private readonly logger;
    constructor(ratingRepository: Repository<VendorRating>, flagRepository: Repository<VendorRatingFlag>, assignmentRepository: Repository<TicketAssignment>, vendorRepository: Repository<VendorProfile>, userRepository: Repository<User>);
    createRating(raterId: string, request: CreateRatingRequest): Promise<RatingResponse>;
    private validateRatingRequest;
    private validateCategoryRatings;
    private canUserRateAssignment;
    private determineRatingSource;
    private calculateCompletionTime;
    private calculateResponseTime;
    getVendorRatings(vendorId: string, filters?: {
        status?: RatingStatus;
        source?: RatingSource;
        minRating?: number;
        maxRating?: number;
        startDate?: Date;
        endDate?: Date;
        limit?: number;
        offset?: number;
    }): Promise<{
        ratings: VendorRating[];
        total: number;
    }>;
    getVendorRatingAnalytics(vendorId: string, period?: 'month' | 'quarter' | 'year'): Promise<RatingAnalytics>;
    private calculateRatingTrend;
    private getPeriodKey;
    updateVendorAverageRating(vendorId: string): Promise<void>;
    approveRating(ratingId: string, approverId: string): Promise<RatingResponse>;
    rejectRating(ratingId: string, approverId: string, reason: string): Promise<RatingResponse>;
    flagRating(ratingId: string, flaggedBy: string, reason: string, flagType?: string): Promise<{
        success: boolean;
        message?: string;
    }>;
    respondToRating(ratingId: string, vendorId: string, response: string): Promise<RatingResponse>;
    markRatingAsHelpful(ratingId: string, userId: string): Promise<{
        success: boolean;
        helpfulCount: number;
    }>;
    getPendingRatings(filters?: {
        limit?: number;
        offset?: number;
    }): Promise<{
        ratings: VendorRating[];
        total: number;
    }>;
    getTopRatedVendors(limit?: number, specialization?: string): Promise<Array<{
        vendor: VendorProfile;
        averageRating: number;
        totalRatings: number;
    }>>;
    getReviewSummary(vendorId: string): Promise<ReviewSummary>;
    private extractCommonPhrases;
    updateAllVendorRatings(): Promise<void>;
    processRatingAnalytics(): Promise<void>;
}
