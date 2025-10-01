import { Repository } from 'typeorm';
import { UserAuditLog } from '../entities/user-audit-log.entity';
export declare enum AuthEventType {
    LOGIN_SUCCESS = "LOGIN_SUCCESS",
    LOGIN_FAILED = "LOGIN_FAILED",
    LOGOUT = "LOGOUT",
    REGISTER_SUCCESS = "REGISTER_SUCCESS",
    REGISTER_FAILED = "REGISTER_FAILED",
    PASSWORD_RESET_REQUEST = "PASSWORD_RESET_REQUEST",
    PASSWORD_RESET_SUCCESS = "PASSWORD_RESET_SUCCESS",
    PASSWORD_RESET_FAILED = "PASSWORD_RESET_FAILED",
    EMAIL_VERIFICATION_SUCCESS = "EMAIL_VERIFICATION_SUCCESS",
    EMAIL_VERIFICATION_FAILED = "EMAIL_VERIFICATION_FAILED",
    TOKEN_REFRESH = "TOKEN_REFRESH",
    TOKEN_REFRESH_FAILED = "TOKEN_REFRESH_FAILED",
    ACCOUNT_LOCKED = "ACCOUNT_LOCKED",
    ACCOUNT_UNLOCKED = "ACCOUNT_UNLOCKED",
    PROFILE_UPDATE = "PROFILE_UPDATE",
    ROLE_CHANGE = "ROLE_CHANGE"
}
export declare class AuthLoggerService {
    private readonly auditLogRepository;
    constructor(auditLogRepository: Repository<UserAuditLog>);
    logAuthEvent(eventType: AuthEventType, userId: string, details?: {
        ipAddress?: string;
        userAgent?: string;
        additionalData?: Record<string, any>;
        error?: string;
    }): Promise<void>;
    logLoginSuccess(userId: string, ipAddress?: string, userAgent?: string): Promise<void>;
    logLoginFailed(email: string, ipAddress?: string, userAgent?: string, error?: string): Promise<void>;
    logRegisterSuccess(userId: string, email: string, ipAddress?: string, userAgent?: string): Promise<void>;
    logRegisterFailed(email: string, ipAddress?: string, userAgent?: string, error?: string): Promise<void>;
    logTokenRefresh(userId: string, success: boolean, error?: string): Promise<void>;
    logProfileUpdate(userId: string, oldData?: any, newData?: any): Promise<void>;
    getUserAuthHistory(userId: string, limit?: number): Promise<UserAuditLog[]>;
    getFailedLoginAttempts(email: string, since: Date): Promise<number>;
}
