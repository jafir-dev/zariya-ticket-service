"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../entities/user.entity");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
let VendorService = class VendorService {
    constructor(userRepository, vendorProfileRepository) {
        this.userRepository = userRepository;
        this.vendorProfileRepository = vendorProfileRepository;
    }
    async registerVendor(userId, vendorRegistrationDto) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['vendorProfile'],
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (user.role !== user_entity_1.UserRole.VENDOR) {
            user.role = user_entity_1.UserRole.VENDOR;
            await this.userRepository.save(user);
        }
        if (user.vendorProfile) {
            throw new common_1.ConflictException('Vendor profile already exists for this user');
        }
        const vendorProfile = this.vendorProfileRepository.create({
            userId,
            approvalStatus: vendor_profile_entity_1.VendorApprovalStatus.PENDING,
            ...vendorRegistrationDto,
        });
        return await this.vendorProfileRepository.save(vendorProfile);
    }
    async getVendorProfile(userId) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        return vendorProfile;
    }
    async updateVendorProfile(userId, vendorUpdateDto) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        if (vendorProfile.approvalStatus === vendor_profile_entity_1.VendorApprovalStatus.APPROVED) {
            const protectedFields = ['companyName', 'businessLicense', 'insuranceInfo'];
            const hasProtectedFields = protectedFields.some(field => vendorUpdateDto[field] !== undefined);
            if (hasProtectedFields) {
                throw new common_1.BadRequestException('Cannot update protected fields for approved vendors');
            }
        }
        Object.assign(vendorProfile, vendorUpdateDto);
        return await this.vendorProfileRepository.save(vendorProfile);
    }
    async approveVendor(userId, approvalDto) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        vendorProfile.approvalStatus = approvalDto.status === 'APPROVED'
            ? vendor_profile_entity_1.VendorApprovalStatus.APPROVED
            : vendor_profile_entity_1.VendorApprovalStatus.REJECTED;
        vendorProfile.approvalNotes = approvalDto.approvalNotes || null;
        return await this.vendorProfileRepository.save(vendorProfile);
    }
    async updateVendorAvailability(userId, availabilityDto) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        if (vendorProfile.approvalStatus !== vendor_profile_entity_1.VendorApprovalStatus.APPROVED) {
            throw new common_1.BadRequestException('Only approved vendors can update availability');
        }
        Object.assign(vendorProfile, availabilityDto);
        return await this.vendorProfileRepository.save(vendorProfile);
    }
    async getAvailableVendors(specialization, serviceArea, limit = 20, offset = 0) {
        const queryBuilder = this.vendorProfileRepository.createQueryBuilder('vendor')
            .where('vendor.approvalStatus = :status', { status: vendor_profile_entity_1.VendorApprovalStatus.APPROVED })
            .andWhere('vendor.isAvailable = true')
            .andWhere('vendor.currentJobs < vendor.maxConcurrentJobs');
        if (specialization) {
            queryBuilder.andWhere(':specialization = ANY(vendor.specializations)', { specialization });
        }
        if (serviceArea) {
            queryBuilder.andWhere(':serviceArea = ANY(vendor.serviceAreas)', { serviceArea });
        }
        return await queryBuilder
            .orderBy('vendor.rating', 'DESC')
            .addOrderBy('vendor.completedJobs', 'DESC')
            .limit(limit)
            .offset(offset)
            .getManyAndCount();
    }
    async getVendorsByApprovalStatus(status) {
        return await this.vendorProfileRepository.find({
            where: { approvalStatus: status },
            relations: ['userId'],
        });
    }
    async incrementCurrentJobs(userId) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        if (vendorProfile.currentJobs >= vendorProfile.maxConcurrentJobs) {
            throw new common_1.BadRequestException('Vendor has reached maximum concurrent jobs limit');
        }
        vendorProfile.currentJobs += 1;
        await this.vendorProfileRepository.save(vendorProfile);
    }
    async decrementCurrentJobs(userId) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        if (vendorProfile.currentJobs > 0) {
            vendorProfile.currentJobs -= 1;
            await this.vendorProfileRepository.save(vendorProfile);
        }
    }
    async incrementCompletedJobs(userId) {
        const vendorProfile = await this.vendorProfileRepository.findOne({
            where: { userId },
        });
        if (!vendorProfile) {
            throw new common_1.NotFoundException('Vendor profile not found');
        }
        vendorProfile.completedJobs += 1;
        await this.vendorProfileRepository.save(vendorProfile);
    }
};
exports.VendorService = VendorService;
exports.VendorService = VendorService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], VendorService);
//# sourceMappingURL=vendor.service.js.map