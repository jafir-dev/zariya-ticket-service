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
exports.VendorRatingFlag = exports.VendorRating = exports.RatingStatus = exports.RatingCategory = exports.RatingSource = void 0;
const typeorm_1 = require("typeorm");
const assignment_entity_1 = require("./assignment.entity");
const user_entity_1 = require("./user.entity");
const vendor_profile_entity_1 = require("./vendor-profile.entity");
var RatingSource;
(function (RatingSource) {
    RatingSource["TENANT"] = "TENANT";
    RatingSource["SUPERVISOR"] = "SUPERVISOR";
    RatingSource["SYSTEM"] = "SYSTEM";
})(RatingSource || (exports.RatingSource = RatingSource = {}));
var RatingCategory;
(function (RatingCategory) {
    RatingCategory["QUALITY"] = "QUALITY";
    RatingCategory["TIMELINESS"] = "TIMELINESS";
    RatingCategory["PROFESSIONALISM"] = "PROFESSIONALISM";
    RatingCategory["COMMUNICATION"] = "COMMUNICATION";
    RatingCategory["VALUE"] = "VALUE";
})(RatingCategory || (exports.RatingCategory = RatingCategory = {}));
var RatingStatus;
(function (RatingStatus) {
    RatingStatus["PENDING"] = "PENDING";
    RatingStatus["APPROVED"] = "APPROVED";
    RatingStatus["REJECTED"] = "REJECTED";
    RatingStatus["FLAGGED"] = "FLAGGED";
})(RatingStatus || (exports.RatingStatus = RatingStatus = {}));
let VendorRating = class VendorRating {
};
exports.VendorRating = VendorRating;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], VendorRating.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'vendor_id' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRating.prototype, "vendorId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'assignment_id' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRating.prototype, "assignmentId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'rater_id' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRating.prototype, "raterId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: RatingSource,
    }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRating.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'decimal',
        precision: 3,
        scale: 2,
        default: 0.00,
    }),
    __metadata("design:type", Number)
], VendorRating.prototype, "overallRating", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'json',
        nullable: true,
    }),
    __metadata("design:type", Object)
], VendorRating.prototype, "categoryRatings", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], VendorRating.prototype, "review", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: RatingStatus,
        default: RatingStatus.PENDING,
    }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRating.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'simple-array', nullable: true }),
    __metadata("design:type", Array)
], VendorRating.prototype, "tags", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], VendorRating.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_verified', default: false }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", Boolean)
], VendorRating.prototype, "isVerified", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verified_by', nullable: true }),
    __metadata("design:type", String)
], VendorRating.prototype, "verifiedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verified_at', type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], VendorRating.prototype, "verifiedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_anonymous', default: false }),
    __metadata("design:type", Boolean)
], VendorRating.prototype, "isAnonymous", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'helpful_count', default: 0 }),
    __metadata("design:type", Number)
], VendorRating.prototype, "helpfulCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'report_count', default: 0 }),
    __metadata("design:type", Number)
], VendorRating.prototype, "reportCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'response_from_vendor', type: 'text', nullable: true }),
    __metadata("design:type", String)
], VendorRating.prototype, "responseFromVendor", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'response_date', type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], VendorRating.prototype, "responseDate", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], VendorRating.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], VendorRating.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => vendor_profile_entity_1.VendorProfile, vendor => vendor.ratings),
    __metadata("design:type", vendor_profile_entity_1.VendorProfile)
], VendorRating.prototype, "vendor", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => assignment_entity_1.TicketAssignment, assignment => assignment.id),
    __metadata("design:type", assignment_entity_1.TicketAssignment)
], VendorRating.prototype, "assignment", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, user => user.id),
    __metadata("design:type", user_entity_1.User)
], VendorRating.prototype, "rater", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => VendorRatingFlag, flag => flag.rating),
    __metadata("design:type", Array)
], VendorRating.prototype, "flags", void 0);
exports.VendorRating = VendorRating = __decorate([
    (0, typeorm_1.Entity)('vendor_ratings')
], VendorRating);
let VendorRatingFlag = class VendorRatingFlag {
};
exports.VendorRatingFlag = VendorRatingFlag;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'rating_id' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "ratingId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'flagged_by' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "flaggedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ['INAPPROPRIATE', 'SPAM', 'FAKE', 'HARASSMENT', 'OTHER'],
        default: 'OTHER',
    }),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "flagType", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'is_resolved', default: false }),
    __metadata("design:type", Boolean)
], VendorRatingFlag.prototype, "isResolved", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'resolved_by', nullable: true }),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "resolvedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'resolved_at', type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], VendorRatingFlag.prototype, "resolvedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'resolution_notes', type: 'text', nullable: true }),
    __metadata("design:type", String)
], VendorRatingFlag.prototype, "resolutionNotes", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], VendorRatingFlag.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], VendorRatingFlag.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => VendorRating, rating => rating.flags),
    __metadata("design:type", VendorRating)
], VendorRatingFlag.prototype, "rating", void 0);
exports.VendorRatingFlag = VendorRatingFlag = __decorate([
    (0, typeorm_1.Entity)('vendor_rating_flags')
], VendorRatingFlag);
//# sourceMappingURL=vendor-rating.entity.js.map