import { VendorRating } from './vendor-rating.entity';
export declare enum VendorStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    SUSPENDED = "SUSPENDED"
}
export declare enum VerificationStatus {
    NOT_VERIFIED = "NOT_VERIFIED",
    PENDING = "PENDING",
    VERIFIED = "VERIFIED",
    REJECTED = "REJECTED"
}
export declare class VendorProfile {
    id: string;
    userId: string;
    businessName: string;
    businessType: string;
    contactEmail: string;
    contactPhone: string;
    businessAddress: string;
    serviceArea: string[];
    specializations: string[];
    status: VendorStatus;
    verificationStatus: VerificationStatus;
    averageRating: number;
    totalRatings: number;
    completedAssignments: number;
    isActive: boolean;
    isVerified: boolean;
    verificationNotes?: string;
    verifiedBy?: string;
    verifiedAt?: Date;
    businessHours: {
        [key: string]: {
            open: string;
            close: string;
            closed: boolean;
        };
    };
    services: Array<{
        name: string;
        description: string;
        basePrice: number;
        category: string;
    }>;
    licenseNumber?: string;
    insuranceInfo?: {
        provider: string;
        policyNumber: string;
        expiryDate: Date;
        coverageAmount: number;
    };
    bankAccountInfo?: {
        accountNumber: string;
        routingNumber: string;
        accountHolderName: string;
        bankName: string;
    };
    metadata: {
        website?: string;
        socialMedia?: Record<string, string>;
        yearsInBusiness?: number;
        employeeCount?: number;
        certifications?: string[];
        languages?: string[];
    };
    createdAt: Date;
    updatedAt: Date;
    ratings: VendorRating[];
}
