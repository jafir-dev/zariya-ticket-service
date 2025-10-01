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
exports.AuthLoggerService = exports.AuthEventType = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_audit_log_entity_1 = require("../entities/user-audit-log.entity");
var AuthEventType;
(function (AuthEventType) {
    AuthEventType["LOGIN_SUCCESS"] = "LOGIN_SUCCESS";
    AuthEventType["LOGIN_FAILED"] = "LOGIN_FAILED";
    AuthEventType["LOGOUT"] = "LOGOUT";
    AuthEventType["REGISTER_SUCCESS"] = "REGISTER_SUCCESS";
    AuthEventType["REGISTER_FAILED"] = "REGISTER_FAILED";
    AuthEventType["PASSWORD_RESET_REQUEST"] = "PASSWORD_RESET_REQUEST";
    AuthEventType["PASSWORD_RESET_SUCCESS"] = "PASSWORD_RESET_SUCCESS";
    AuthEventType["PASSWORD_RESET_FAILED"] = "PASSWORD_RESET_FAILED";
    AuthEventType["EMAIL_VERIFICATION_SUCCESS"] = "EMAIL_VERIFICATION_SUCCESS";
    AuthEventType["EMAIL_VERIFICATION_FAILED"] = "EMAIL_VERIFICATION_FAILED";
    AuthEventType["TOKEN_REFRESH"] = "TOKEN_REFRESH";
    AuthEventType["TOKEN_REFRESH_FAILED"] = "TOKEN_REFRESH_FAILED";
    AuthEventType["ACCOUNT_LOCKED"] = "ACCOUNT_LOCKED";
    AuthEventType["ACCOUNT_UNLOCKED"] = "ACCOUNT_UNLOCKED";
    AuthEventType["PROFILE_UPDATE"] = "PROFILE_UPDATE";
    AuthEventType["ROLE_CHANGE"] = "ROLE_CHANGE";
})(AuthEventType || (exports.AuthEventType = AuthEventType = {}));
let AuthLoggerService = class AuthLoggerService {
    constructor(auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }
    async logAuthEvent(eventType, userId, details = {}) {
        try {
            const auditLog = this.auditLogRepository.create({
                userId,
                action: eventType,
                entityType: 'AUTHENTICATION',
                entityId: userId,
                oldData: details.additionalData ? { before: details.additionalData } : null,
                newData: details.error ? { error: details.error } : null,
                ipAddress: details.ipAddress,
                userAgent: details.userAgent,
            });
            await this.auditLogRepository.save(auditLog);
        }
        catch (error) {
            console.error('Failed to log auth event:', error);
        }
    }
    async logLoginSuccess(userId, ipAddress, userAgent) {
        await this.logAuthEvent(AuthEventType.LOGIN_SUCCESS, userId, {
            ipAddress,
            userAgent,
        });
    }
    async logLoginFailed(email, ipAddress, userAgent, error) {
        await this.logAuthEvent(AuthEventType.LOGIN_FAILED, 'unknown', {
            ipAddress,
            userAgent,
            additionalData: { email },
            error,
        });
    }
    async logRegisterSuccess(userId, email, ipAddress, userAgent) {
        await this.logAuthEvent(AuthEventType.REGISTER_SUCCESS, userId, {
            ipAddress,
            userAgent,
            additionalData: { email },
        });
    }
    async logRegisterFailed(email, ipAddress, userAgent, error) {
        await this.logAuthEvent(AuthEventType.REGISTER_FAILED, 'unknown', {
            ipAddress,
            userAgent,
            additionalData: { email },
            error,
        });
    }
    async logTokenRefresh(userId, success, error) {
        const eventType = success ? AuthEventType.TOKEN_REFRESH : AuthEventType.TOKEN_REFRESH_FAILED;
        await this.logAuthEvent(eventType, userId, {
            error: success ? undefined : error,
        });
    }
    async logProfileUpdate(userId, oldData, newData) {
        await this.logAuthEvent(AuthEventType.PROFILE_UPDATE, userId, {
            additionalData: {
                profileChange: true,
                oldData,
                newData,
            },
        });
    }
    async getUserAuthHistory(userId, limit = 50) {
        return this.auditLogRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }
    async getFailedLoginAttempts(email, since) {
        return this.auditLogRepository.count({
            where: {
                action: AuthEventType.LOGIN_FAILED,
                newData: { email },
                createdAt: (0, typeorm_2.MoreThanOrEqual)(since),
            },
        });
    }
};
exports.AuthLoggerService = AuthLoggerService;
exports.AuthLoggerService = AuthLoggerService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_audit_log_entity_1.UserAuditLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AuthLoggerService);
//# sourceMappingURL=auth-logger.service.js.map