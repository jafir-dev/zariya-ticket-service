import { VendorRatingService, CreateRatingRequest, RatingResponse, RatingAnalytics, VendorTopResponse } from '../services/vendor-rating.service';
import { RatingSource, RatingCategory, RatingStatus } from '../entities/vendor-rating.entity';
export declare class VendorRatingController {
    private readonly ratingService;
    constructor(ratingService: VendorRatingService);
    createRating(req: any, request: CreateRatingRequest): Promise<RatingResponse>;
    getVendorRatings(vendorId: string, page?: number, limit?: number, source?: RatingSource, status?: RatingStatus): Promise<{
        success: boolean;
        data?: {
            ratings: RatingResponse[];
            total: number;
            page: number;
            limit: number;
            averageRating: number;
        };
        error?: string;
    }>;
    getVendorAnalytics(vendorId: string, period?: 'week' | 'month' | 'quarter' | 'year'): Promise<{
        success: boolean;
        data?: RatingAnalytics;
        error?: string;
    }>;
    approveRating(ratingId: string, req: any): Promise<RatingResponse>;
    rejectRating(ratingId: string, req: any, body: {
        reason: string;
    }): Promise<RatingResponse>;
    addVendorResponse(ratingId: string, req: any, body: {
        response: string;
    }): Promise<RatingResponse>;
    flagRating(ratingId: string, req: any, body: {
        reason: string;
        flagType: string;
    }): Promise<{
        success: boolean;
        message?: string;
        error?: string;
    }>;
    getPendingRatings(page?: number, limit?: number): Promise<{
        success: boolean;
        data?: {
            ratings: RatingResponse[];
            total: number;
            page: number;
            limit: number;
        };
        error?: string;
    }>;
    getTopVendors(limit?: number, category?: RatingCategory, minRatings?: number): Promise<{
        success: boolean;
        data?: VendorTopResponse[];
        error?: string;
    }>;
    getRatingTrends(vendorId: string, period?: 'week' | 'month' | 'quarter' | 'year'): Promise<{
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
    }>;
    getVendorRatingSummary(vendorId: string): Promise<{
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
    }>;
    deleteRating(ratingId: string): Promise<{
        success: boolean;
        message?: string;
        error?: string;
    }>;
    markRatingHelpful(ratingId: string): Promise<{
        success: boolean;
        message?: string;
        error?: string;
    }>;
    getAdminDashboard(): Promise<{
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
    }>;
    exportRatings(vendorId: string, format?: 'csv' | 'json', period?: 'week' | 'month' | 'quarter' | 'year'): Promise<{
        success: boolean;
        data?: {
            format: string;
            content: string;
            filename: string;
        };
        error?: string;
    }>;
}
