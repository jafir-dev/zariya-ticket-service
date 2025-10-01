export declare enum VendorApprovalStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED"
}
export declare enum VendorSpecialization {
    PLUMBING = "PLUMBING",
    ELECTRICAL = "ELECTRICAL",
    HVAC = "HVAC",
    CARPENTRY = "CARPENTRY",
    PAINTING = "PAINTING",
    LANDSCAPING = "LANDSCAPING",
    CLEANING = "CLEANING",
    PEST_CONTROL = "PEST_CONTROL",
    SECURITY = "SECURITY",
    GENERAL_MAINTENANCE = "GENERAL_MAINTENANCE"
}
export declare class VendorProfile {
    userId: string;
    companyName: string;
    specializations: VendorSpecialization[];
    serviceAreas: string[];
    contactPerson: string;
    contactPhone: string;
    businessLicense: string;
    insuranceInfo: string;
    approvalStatus: VendorApprovalStatus;
    isAvailable: boolean;
    maxConcurrentJobs: number;
    currentJobs: number;
    serviceRadius: number;
    preferredJobTypes: string[];
    rating: number;
    completedJobs: number;
    approvalNotes: string;
    createdAt: Date;
    updatedAt: Date;
}
