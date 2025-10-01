import { VendorService } from '../services/vendor.service';
import { VendorRegistrationDto, VendorUpdateDto, VendorApprovalDto, VendorAvailabilityDto } from '../dto/vendor-registration.dto';
import { VendorProfile, VendorApprovalStatus, VendorSpecialization } from '../entities/vendor-profile.entity';
export declare class VendorController {
    private readonly vendorService;
    constructor(vendorService: VendorService);
    registerVendor(req: any, vendorRegistrationDto: VendorRegistrationDto): Promise<VendorProfile>;
    getVendorProfile(req: any): Promise<VendorProfile>;
    updateVendorProfile(req: any, vendorUpdateDto: VendorUpdateDto): Promise<VendorProfile>;
    updateVendorAvailability(req: any, availabilityDto: VendorAvailabilityDto): Promise<VendorProfile>;
    getAvailableVendors(specialization?: VendorSpecialization, serviceArea?: string, limit?: number, offset?: number): Promise<[VendorProfile[], number]>;
    getVendorsByStatus(status: VendorApprovalStatus): Promise<VendorProfile[]>;
    approveVendor(userId: string, approvalDto: VendorApprovalDto): Promise<VendorProfile>;
    getVendorProfileById(userId: string): Promise<VendorProfile>;
}
