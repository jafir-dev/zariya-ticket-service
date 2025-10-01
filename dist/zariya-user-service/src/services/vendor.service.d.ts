import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { VendorProfile, VendorApprovalStatus, VendorSpecialization } from '../entities/vendor-profile.entity';
import { VendorRegistrationDto, VendorUpdateDto, VendorApprovalDto, VendorAvailabilityDto } from '../dto/vendor-registration.dto';
export declare class VendorService {
    private userRepository;
    private vendorProfileRepository;
    constructor(userRepository: Repository<User>, vendorProfileRepository: Repository<VendorProfile>);
    registerVendor(userId: string, vendorRegistrationDto: VendorRegistrationDto): Promise<VendorProfile>;
    getVendorProfile(userId: string): Promise<VendorProfile>;
    updateVendorProfile(userId: string, vendorUpdateDto: VendorUpdateDto): Promise<VendorProfile>;
    approveVendor(userId: string, approvalDto: VendorApprovalDto): Promise<VendorProfile>;
    updateVendorAvailability(userId: string, availabilityDto: VendorAvailabilityDto): Promise<VendorProfile>;
    getAvailableVendors(specialization?: VendorSpecialization, serviceArea?: string, limit?: number, offset?: number): Promise<[VendorProfile[], number]>;
    getVendorsByApprovalStatus(status: VendorApprovalStatus): Promise<VendorProfile[]>;
    incrementCurrentJobs(userId: string): Promise<void>;
    decrementCurrentJobs(userId: string): Promise<void>;
    incrementCompletedJobs(userId: string): Promise<void>;
}
