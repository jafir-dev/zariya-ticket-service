import { VendorProfile } from './vendor-profile.entity';
export declare enum UserRole {
    TENANT = "TENANT",
    BUILDING_OWNER = "BUILDING_OWNER",
    FMC_HEAD = "FMC_HEAD",
    SUPERVISOR = "SUPERVISOR",
    TECHNICIAN = "TECHNICIAN",
    PROCUREMENT = "PROCUREMENT",
    VENDOR = "VENDOR"
}
export declare class UserProfile {
    userId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string;
    department: string;
    fmcId: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare class User {
    id: string;
    email: string;
    phoneNumber: string;
    role: UserRole;
    isActive: boolean;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
    profile: UserProfile;
    vendorProfile: VendorProfile;
}
