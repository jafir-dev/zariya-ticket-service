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
exports.OtpVerificationResponseDto = exports.OtpResponseDto = exports.OtpVerificationDto = exports.OtpRequestDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class OtpRequestDto {
}
exports.OtpRequestDto = OtpRequestDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Ticket ID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], OtpRequestDto.prototype, "ticketId", void 0);
class OtpVerificationDto {
}
exports.OtpVerificationDto = OtpVerificationDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Ticket ID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], OtpVerificationDto.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: '6-digit OTP code',
        example: '123456',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], OtpVerificationDto.prototype, "otp", void 0);
class OtpResponseDto {
}
exports.OtpResponseDto = OtpResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Success status',
        example: true,
    }),
    __metadata("design:type", Boolean)
], OtpResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Response message',
        example: 'OTP sent to tenant email successfully',
    }),
    __metadata("design:type", String)
], OtpResponseDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'OTP expiration time',
        example: '2025-10-01T15:30:00.000Z',
        required: false,
    }),
    __metadata("design:type", Date)
], OtpResponseDto.prototype, "otpExpiresAt", void 0);
class OtpVerificationResponseDto {
}
exports.OtpVerificationResponseDto = OtpVerificationResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Success status',
        example: true,
    }),
    __metadata("design:type", Boolean)
], OtpVerificationResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Response message',
        example: 'Ticket completed successfully',
    }),
    __metadata("design:type", String)
], OtpVerificationResponseDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Updated ticket information',
        required: false,
    }),
    __metadata("design:type", Object)
], OtpVerificationResponseDto.prototype, "ticket", void 0);
//# sourceMappingURL=otp-request.dto.js.map