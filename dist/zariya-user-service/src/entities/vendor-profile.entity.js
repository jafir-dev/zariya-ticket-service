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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorProfile = exports.VendorSpecialization = exports.VendorApprovalStatus = void 0;
const typeorm_1 = require("typeorm");
var VendorApprovalStatus;
(function (VendorApprovalStatus) {
    VendorApprovalStatus["PENDING"] = "PENDING";
    VendorApprovalStatus["APPROVED"] = "APPROVED";
    VendorApprovalStatus["REJECTED"] = "REJECTED";
})(VendorApprovalStatus || (exports.VendorApprovalStatus = VendorApprovalStatus = {}));
var VendorSpecialization;
(function (VendorSpecialization) {
    VendorSpecialization["PLUMBING"] = "PLUMBING";
    VendorSpecialization["ELECTRICAL"] = "ELECTRICAL";
    VendorSpecialization["HVAC"] = "HVAC";
    VendorSpecialization["CARPENTRY"] = "CARPENTRY";
    VendorSpecialization["PAINTING"] = "PAINTING";
    VendorSpecialization["LANDSCAPING"] = "LANDSCAPING";
    VendorSpecialization["CLEANING"] = "CLEANING";
    VendorSpecialization["PEST_CONTROL"] = "PEST_CONTROL";
    VendorSpecialization["SECURITY"] = "SECURITY";
    VendorSpecialization["GENERAL_MAINTENANCE"] = "GENERAL_MAINTENANCE";
})(VendorSpecialization || (exports.VendorSpecialization = VendorSpecialization = {}));
let VendorProfile = class VendorProfile {
};
exports.VendorProfile = VendorProfile;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ name: 'user_id' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'company_name' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "companyName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'simple-array',
        enum: VendorSpecialization,
    }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "specializations", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'simple-array',
        nullable: true,
    }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "serviceAreas", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'contact_person' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "contactPerson", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'contact_phone' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "contactPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'business_license', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "businessLicense", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'insurance_info', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "insuranceInfo", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: VendorApprovalStatus,
        default: VendorApprovalStatus.PENDING,
    }),
    __metadata("design:type", String)
], VendorProfile.prototype, "approvalStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_available', default: true }),
    __metadata("design:type", Boolean)
], VendorProfile.prototype, "isAvailable", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'max_concurrent_jobs', default: 5 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "maxConcurrentJobs", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'current_jobs', default: 0 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "currentJobs", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'service_radius', default: 50 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "serviceRadius", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'simple-array',
        nullable: true,
    }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "preferredJobTypes", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'rating', type: 'decimal', precision: 3, scale: 2, nullable: true }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "rating", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'completed_jobs', default: 0 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "completedJobs", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'approval_notes', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "approvalNotes", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], VendorProfile.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], VendorProfile.prototype, "updatedAt", void 0);
exports.VendorProfile = VendorProfile = __decorate([
    (0, typeorm_1.Entity)('vendor_profiles')
], VendorProfile);
//# sourceMappingURL=vendor-profile.entity.js.map