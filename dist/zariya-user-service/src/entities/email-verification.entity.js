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
exports.EmailVerification = exports.EmailVerificationStatus = void 0;
const typeorm_1 = require("typeorm");
var EmailVerificationStatus;
(function (EmailVerificationStatus) {
    EmailVerificationStatus["PENDING"] = "PENDING";
    EmailVerificationStatus["VERIFIED"] = "VERIFIED";
    EmailVerificationStatus["EXPIRED"] = "EXPIRED";
})(EmailVerificationStatus || (exports.EmailVerificationStatus = EmailVerificationStatus = {}));
let EmailVerification = class EmailVerification {
};
exports.EmailVerification = EmailVerification;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], EmailVerification.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'user_id' }),
    __metadata("design:type", String)
], EmailVerification.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({ unique: true }),
    __metadata("design:type", String)
], EmailVerification.prototype, "token", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: EmailVerificationStatus,
        default: EmailVerificationStatus.PENDING,
    }),
    __metadata("design:type", String)
], EmailVerification.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'expires_at' }),
    __metadata("design:type", Date)
], EmailVerification.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'verified_at', nullable: true }),
    __metadata("design:type", Date)
], EmailVerification.prototype, "verifiedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    (0, typeorm_1.Index)(),
    __metadata("design:type", Date)
], EmailVerification.prototype, "createdAt", void 0);
exports.EmailVerification = EmailVerification = __decorate([
    (0, typeorm_1.Entity)('email_verifications')
], EmailVerification);
//# sourceMappingURL=email-verification.entity.js.map