import { VendorSpecialization } from '../entities/vendor-profile.entity';
export declare class VendorRegistrationDto {
    companyName: string;
    specializations: VendorSpecialization[];
    serviceAreas: string[];
    contactPerson: string;
    contactPhone: string;
    businessLicense?: string;
    insuranceInfo?: string;
    maxConcurrentJobs?: number;
    serviceRadius?: number;
    preferredJobTypes?: string[];
}
export declare class VendorUpdateDto {
    companyName?: string;
    specializations?: VendorSpecialization[];
    serviceAreas?: string[];
    contactPerson?: string;
    contactPhone?: string;
    businessLicense?: string;
    insuranceInfo?: string;
    isAvailable?: boolean;
    maxConcurrentJobs?: number;
    serviceRadius?: number;
    preferredJobTypes?: string[];
}
export declare class VendorApprovalDto {
    status: 'APPROVED' | 'REJECTED';
    approvalNotes?: string;
}
export declare class VendorAvailabilityDto {
    isAvailable: boolean;
    maxConcurrentJobs?: number;
}
