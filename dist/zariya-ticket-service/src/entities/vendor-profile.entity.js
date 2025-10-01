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
exports.VendorProfile = exports.VerificationStatus = exports.VendorStatus = void 0;
const typeorm_1 = require("typeorm");
const vendor_rating_entity_1 = require("./vendor-rating.entity");
var VendorStatus;
(function (VendorStatus) {
    VendorStatus["PENDING"] = "PENDING";
    VendorStatus["APPROVED"] = "APPROVED";
    VendorStatus["REJECTED"] = "REJECTED";
    VendorStatus["SUSPENDED"] = "SUSPENDED";
})(VendorStatus || (exports.VendorStatus = VendorStatus = {}));
var VerificationStatus;
(function (VerificationStatus) {
    VerificationStatus["NOT_VERIFIED"] = "NOT_VERIFIED";
    VerificationStatus["PENDING"] = "PENDING";
    VerificationStatus["VERIFIED"] = "VERIFIED";
    VerificationStatus["REJECTED"] = "REJECTED";
})(VerificationStatus || (exports.VerificationStatus = VerificationStatus = {}));
let VendorProfile = class VendorProfile {
};
exports.VendorProfile = VendorProfile;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], VendorProfile.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'user_id' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'business_name' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "businessName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'business_type' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "businessType", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'contact_email' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "contactEmail", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'contact_phone' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "contactPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'business_address', type: 'text' }),
    __metadata("design:type", String)
], VendorProfile.prototype, "businessAddress", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'service_area', type: 'simple-array' }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "serviceArea", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'specializations', type: 'simple-array' }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "specializations", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: VendorStatus,
        default: VendorStatus.PENDING,
    }),
    __metadata("design:type", String)
], VendorProfile.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: VerificationStatus,
        default: VerificationStatus.NOT_VERIFIED,
    }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorProfile.prototype, "verificationStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'decimal',
        precision: 3,
        scale: 2,
        default: 0.00,
    }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "averageRating", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'total_ratings', default: 0 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "totalRatings", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'completed_assignments', default: 0 }),
    __metadata("design:type", Number)
], VendorProfile.prototype, "completedAssignments", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_active', default: true }),
    __metadata("design:type", Boolean)
], VendorProfile.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_verified', default: false }),
    __metadata("design:type", Boolean)
], VendorProfile.prototype, "isVerified", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verification_notes', type: 'text', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "verificationNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verified_by', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "verifiedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verified_at', type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], VendorProfile.prototype, "verifiedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], VendorProfile.prototype, "businessHours", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], VendorProfile.prototype, "services", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'license_number', nullable: true }),
    __metadata("design:type", String)
], VendorProfile.prototype, "licenseNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'insurance_info', type: 'json', nullable: true }),
    __metadata("design:type", Object)
], VendorProfile.prototype, "insuranceInfo", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'bank_account_info', type: 'json', nullable: true }),
    __metadata("design:type", Object)
], VendorProfile.prototype, "bankAccountInfo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], VendorProfile.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], VendorProfile.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], VendorProfile.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => vendor_rating_entity_1.VendorRating, rating => rating.vendor),
    __metadata("design:type", Array)
], VendorProfile.prototype, "ratings", void 0);
exports.VendorProfile = VendorProfile = __decorate([
    (0, typeorm_1.Entity)('vendor_profiles')
], VendorProfile);
//# sourceMappingURL=vendor-profile.entity.js.map