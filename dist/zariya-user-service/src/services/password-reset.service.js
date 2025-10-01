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
exports.PasswordResetService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const crypto = __importStar(require("crypto"));
const user_entity_1 = require("../entities/user.entity");
const password_reset_entity_1 = require("../entities/password-reset.entity");
const validation_utils_1 = require("../utils/validation.utils");
const auth_logger_service_1 = require("./auth-logger.service");
let PasswordResetService = class PasswordResetService {
    constructor(userRepository, passwordResetRepository, jwtService, configService, dataSource, authLoggerService) {
        this.userRepository = userRepository;
        this.passwordResetRepository = passwordResetRepository;
        this.jwtService = jwtService;
        this.configService = configService;
        this.dataSource = dataSource;
        this.authLoggerService = authLoggerService;
        this.RESET_TOKEN_EXPIRY = 3600000;
    }
    async requestPasswordReset(requestDto, ipAddress, userAgent) {
        validation_utils_1.ValidationUtils.validateEmail(requestDto.email);
        const user = await this.userRepository.findOne({
            where: { email: requestDto.email },
        });
        if (!user) {
            return;
        }
        if (!user.isActive) {
            await this.authLoggerService.logLoginFailed(requestDto.email, ipAddress, userAgent, 'Account is inactive');
            return;
        }
        const existingReset = await this.passwordResetRepository.findOne({
            where: {
                userId: user.id,
                status: password_reset_entity_1.PasswordResetStatus.PENDING,
            },
        });
        if (existingReset) {
            existingReset.status = password_reset_entity_1.PasswordResetStatus.EXPIRED;
            await this.passwordResetRepository.save(existingReset);
        }
        const resetToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');
        const expiresAt = new Date(Date.now() + this.RESET_TOKEN_EXPIRY);
        const passwordReset = this.passwordResetRepository.create({
            userId: user.id,
            token: hashedToken,
            status: password_reset_entity_1.PasswordResetStatus.PENDING,
            expiresAt,
        });
        await this.passwordResetRepository.save(passwordReset);
        await this.authLoggerService.logAuthEvent(auth_logger_service_1.AuthEventType.PASSWORD_RESET_REQUEST, user.id, {
            ipAddress,
            userAgent,
            additionalData: { email: requestDto.email },
        });
        console.log(`Password reset token for ${requestDto.email}: ${resetToken}`);
    }
    async resetPassword(resetDto, ipAddress, userAgent) {
        if (resetDto.newPassword !== resetDto.passwordConfirmation) {
            throw new common_1.BadRequestException('Passwords do not match');
        }
        validation_utils_1.ValidationUtils.validatePassword(resetDto.newPassword);
        const passwordReset = await this.passwordResetRepository.findOne({
            where: {
                token: resetDto.token,
                status: password_reset_entity_1.PasswordResetStatus.PENDING,
            },
        });
        if (!passwordReset) {
            throw new common_1.NotFoundException('Invalid or expired reset token');
        }
        if (new Date() > passwordReset.expiresAt) {
            passwordReset.status = password_reset_entity_1.PasswordResetStatus.EXPIRED;
            await this.passwordResetRepository.save(passwordReset);
            throw new common_1.BadRequestException('Reset token has expired');
        }
        const user = await this.userRepository.findOne({
            where: { id: passwordReset.userId },
        });
        if (!user || !user.isActive) {
            throw new common_1.NotFoundException('User not found or account is inactive');
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            passwordReset.status = password_reset_entity_1.PasswordResetStatus.USED;
            passwordReset.usedAt = new Date();
            await queryRunner.manager.save(passwordReset);
            await this.authLoggerService.logAuthEvent(auth_logger_service_1.AuthEventType.PASSWORD_RESET_SUCCESS, user.id, {
                ipAddress,
                userAgent,
            });
            await queryRunner.commitTransaction();
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            await this.authLoggerService.logAuthEvent(auth_logger_service_1.AuthEventType.PASSWORD_RESET_FAILED, user.id, {
                ipAddress,
                userAgent,
                error: error.message,
            });
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async validateResetToken(token) {
        const passwordReset = await this.passwordResetRepository.findOne({
            where: {
                token,
                status: password_reset_entity_1.PasswordResetStatus.PENDING,
            },
        });
        if (!passwordReset) {
            return false;
        }
        return new Date() <= passwordReset.expiresAt;
    }
    async cleanupExpiredTokens() {
        const result = await this.passwordResetRepository.update({
            expiresAt: (0, typeorm_2.LessThan)(new Date()),
            status: password_reset_entity_1.PasswordResetStatus.PENDING,
        }, {
            status: password_reset_entity_1.PasswordResetStatus.EXPIRED,
        });
        console.log(`Cleaned up ${result.affected} expired password reset tokens`);
    }
};
exports.PasswordResetService = PasswordResetService;
exports.PasswordResetService = PasswordResetService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(password_reset_entity_1.PasswordReset)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService,
        typeorm_2.DataSource,
        auth_logger_service_1.AuthLoggerService])
], PasswordResetService);
//# sourceMappingURL=password-reset.service.js.map