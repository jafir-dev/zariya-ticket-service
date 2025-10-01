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
exports.VendorController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const vendor_service_1 = require("../services/vendor.service");
const vendor_registration_dto_1 = require("../dto/vendor-registration.dto");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
let VendorController = class VendorController {
    constructor(vendorService) {
        this.vendorService = vendorService;
    }
    async registerVendor(req, vendorRegistrationDto) {
        return await this.vendorService.registerVendor(req.user.id, vendorRegistrationDto);
    }
    async getVendorProfile(req) {
        return await this.vendorService.getVendorProfile(req.user.id);
    }
    async updateVendorProfile(req, vendorUpdateDto) {
        return await this.vendorService.updateVendorProfile(req.user.id, vendorUpdateDto);
    }
    async updateVendorAvailability(req, availabilityDto) {
        return await this.vendorService.updateVendorAvailability(req.user.id, availabilityDto);
    }
    async getAvailableVendors(specialization, serviceArea, limit = 20, offset = 0) {
        return await this.vendorService.getAvailableVendors(specialization, serviceArea, limit, offset);
    }
    async getVendorsByStatus(status) {
        return await this.vendorService.getVendorsByApprovalStatus(status);
    }
    async approveVendor(userId, approvalDto) {
        return await this.vendorService.approveVendor(userId, approvalDto);
    }
    async getVendorProfileById(userId) {
        return await this.vendorService.getVendorProfile(userId);
    }
};
exports.VendorController = VendorController;
__decorate([
    (0, common_1.Post)('register'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Register as a vendor' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Vendor registration successful' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Bad request' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Vendor profile already exists' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, vendor_registration_dto_1.VendorRegistrationDto]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "registerVendor", null);
__decorate([
    (0, common_1.Get)('profile'),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor profile' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor profile retrieved' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor profile not found' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "getVendorProfile", null);
__decorate([
    (0, common_1.Put)('profile'),
    (0, swagger_1.ApiOperation)({ summary: 'Update vendor profile' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor profile updated' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Bad request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor profile not found' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, vendor_registration_dto_1.VendorUpdateDto]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "updateVendorProfile", null);
__decorate([
    (0, common_1.Put)('availability'),
    (0, swagger_1.ApiOperation)({ summary: 'Update vendor availability' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor availability updated' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Bad request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor profile not found' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, vendor_registration_dto_1.VendorAvailabilityDto]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "updateVendorAvailability", null);
__decorate([
    (0, common_1.Get)('available'),
    (0, swagger_1.ApiOperation)({ summary: 'Get available vendors' }),
    (0, swagger_1.ApiQuery)({ name: 'specialization', enum: vendor_profile_entity_1.VendorSpecialization, required: false }),
    (0, swagger_1.ApiQuery)({ name: 'serviceArea', required: false }),
    (0, swagger_1.ApiQuery)({ name: 'limit', type: Number, required: false }),
    (0, swagger_1.ApiQuery)({ name: 'offset', type: Number, required: false }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Available vendors retrieved' }),
    __param(0, (0, common_1.Query)('specialization')),
    __param(1, (0, common_1.Query)('serviceArea')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Number, Number]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "getAvailableVendors", null);
__decorate([
    (0, common_1.Get)('by-status/:status'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendors by approval status' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendors retrieved' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden' }),
    __param(0, (0, common_1.Param)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "getVendorsByStatus", null);
__decorate([
    (0, common_1.Put)(':userId/approve'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Approve or reject vendor' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor approval status updated' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor profile not found' }),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, vendor_registration_dto_1.VendorApprovalDto]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "approveVendor", null);
__decorate([
    (0, common_1.Get)(':userId/profile'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.TECHNICIAN),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor profile by user ID' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vendor profile retrieved' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor profile not found' }),
    __param(0, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorController.prototype, "getVendorProfileById", null);
exports.VendorController = VendorController = __decorate([
    (0, swagger_1.ApiTags)('vendors'),
    (0, common_1.Controller)('vendors'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [vendor_service_1.VendorService])
], VendorController);
//# sourceMappingURL=vendor.controller.js.map