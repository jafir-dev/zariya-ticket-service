"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailVerificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const crypto = __importStar(require("crypto"));
const user_entity_1 = require("../entities/user.entity");
const email_verification_entity_1 = require("../entities/email-verification.entity");
const auth_logger_service_1 = require("./auth-logger.service");
let EmailVerificationService = class EmailVerificationService {
    constructor(userRepository, emailVerificationRepository, authLoggerService) {
        this.userRepository = userRepository;
        this.emailVerificationRepository = emailVerificationRepository;
        this.authLoggerService = authLoggerService;
        this.VERIFICATION_TOKEN_EXPIRY = 86400000;
    }
    async generateVerificationToken(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (user.emailVerified) {
            throw new common_1.BadRequestException('Email is already verified');
        }
        await this.emailVerificationRepository.update({
            userId,
            status: email_verification_entity_1.EmailVerificationStatus.PENDING,
        }, {
            status: email_verification_entity_1.EmailVerificationStatus.EXPIRED,
        });
        const verificationToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto
            .createHash('sha256')
            .update(verificationToken)
            .digest('hex');
        const expiresAt = new Date(Date.now() + this.VERIFICATION_TOKEN_EXPIRY);
        const emailVerification = this.emailVerificationRepository.create({
            userId,
            token: hashedToken,
            status: email_verification_entity_1.EmailVerificationStatus.PENDING,
            expiresAt,
        });
        await this.emailVerificationRepository.save(emailVerification);
        await this.authLoggerService.logAuthEvent(auth_logger_service_1.AuthEventType.EMAIL_VERIFICATION_SUCCESS, userId, {
            additionalData: { email: user.email, tokenSent: true },
        });
        console.log(`Email verification token for ${user.email}: ${verificationToken}`);
        return verificationToken;
    }
    async verifyEmail(token, ipAddress, userAgent) {
        const emailVerification = await this.emailVerificationRepository.findOne({
            where: {
                token,
                status: email_verification_entity_1.EmailVerificationStatus.PENDING,
            },
        });
        if (!emailVerification) {
            throw new common_1.BadRequestException('Invalid verification token');
        }
        if (new Date() > emailVerification.expiresAt) {
            emailVerification.status = email_verification_entity_1.EmailVerificationStatus.EXPIRED;
            await this.emailVerificationRepository.save(emailVerification);
            throw new common_1.BadRequestException('Verification token has expired');
        }
        const user = await this.userRepository.findOne({
            where: { id: emailVerification.userId },
        });
        if (!user || !user.isActive) {
            throw new common_1.NotFoundException('User not found or account is inactive');
        }
        user.emailVerified = true;
        await this.userRepository.save(user);
        emailVerification.status = email_verification_entity_1.EmailVerificationStatus.VERIFIED;
        emailVerification.verifiedAt = new Date();
        await this.emailVerificationRepository.save(emailVerification);
        await this.authLoggerService.logAuthEvent(auth_logger_service_1.AuthEventType.EMAIL_VERIFICATION_SUCCESS, user.id, {
            ipAddress,
            userAgent,
            additionalData: { emailVerified: true },
        });
    }
    async resendVerificationEmail(email) {
        const user = await this.userRepository.findOne({
            where: { email },
        });
        if (!user) {
            return;
        }
        if (user.emailVerified) {
            return;
        }
        if (!user.isActive) {
            return;
        }
        await this.generateVerificationToken(user.id);
    }
    async validateVerificationToken(token) {
        const emailVerification = await this.emailVerificationRepository.findOne({
            where: {
                token,
                status: email_verification_entity_1.EmailVerificationStatus.PENDING,
            },
        });
        if (!emailVerification) {
            return false;
        }
        return new Date() <= emailVerification.expiresAt;
    }
    async cleanupExpiredTokens() {
        const result = await this.emailVerificationRepository.update({
            expiresAt: (0, typeorm_2.LessThan)(new Date()),
            status: email_verification_entity_1.EmailVerificationStatus.PENDING,
        }, {
            status: email_verification_entity_1.EmailVerificationStatus.EXPIRED,
        });
        console.log(`Cleaned up ${result.affected} expired email verification tokens`);
    }
};
exports.EmailVerificationService = EmailVerificationService;
exports.EmailVerificationService = EmailVerificationService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(email_verification_entity_1.EmailVerification)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        auth_logger_service_1.AuthLoggerService])
], EmailVerificationService);
//# sourceMappingURL=email-verification.service.js.map