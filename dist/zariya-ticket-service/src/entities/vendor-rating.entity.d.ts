import { TicketAssignment } from './assignment.entity';
import { User } from './user.entity';
import { VendorProfile } from './vendor-profile.entity';
export declare enum RatingSource {
    TENANT = "TENANT",
    SUPERVISOR = "SUPERVISOR",
    SYSTEM = "SYSTEM"
}
export declare enum RatingCategory {
    QUALITY = "QUALITY",
    TIMELINESS = "TIMELINESS",
    PROFESSIONALISM = "PROFESSIONALISM",
    COMMUNICATION = "COMMUNICATION",
    VALUE = "VALUE"
}
export declare enum RatingStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    FLAGGED = "FLAGGED"
}
export declare class VendorRating {
    id: string;
    vendorId: string;
    assignmentId: string;
    raterId: string;
    source: RatingSource;
    overallRating: number;
    categoryRatings: {
        [key in RatingCategory]?: number;
    };
    review: string;
    status: RatingStatus;
    tags: string[];
    metadata: {
        responseTime?: number;
        completionTime?: number;
        complexity?: 'SIMPLE' | 'MODERATE' | 'COMPLEX';
        weatherConditions?: string;
        emergency?: boolean;
        additionalServices?: string[];
        issuesEncountered?: string[];
    };
    isVerified: boolean;
    verifiedBy?: string;
    verifiedAt?: Date;
    isAnonymous: boolean;
    helpfulCount: number;
    reportCount: number;
    responseFromVendor?: string;
    responseDate?: Date;
    createdAt: Date;
    updatedAt: Date;
    vendor: VendorProfile;
    assignment: TicketAssignment;
    rater: User;
    flags: VendorRatingFlag[];
}
export declare class VendorRatingFlag {
    id: string;
    ratingId: string;
    flaggedBy: string;
    reason: string;
    flagType: string;
    isResolved: boolean;
    resolvedBy?: string;
    resolvedAt?: Date;
    resolutionNotes?: string;
    createdAt: Date;
    updatedAt: Date;
    rating: VendorRating;
}
