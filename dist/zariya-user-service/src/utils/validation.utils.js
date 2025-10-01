"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationUtils = void 0;
const common_1 = require("@nestjs/common");
const security_config_1 = require("../config/security.config");
class ValidationUtils {
    static validateEmail(email) {
        if (!email) {
            throw new common_1.BadRequestException('Email is required');
        }
        if (email.length > security_config_1.SecurityConfig.EMAIL_MAX_LENGTH) {
            throw new common_1.BadRequestException('Email is too long');
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            throw new common_1.BadRequestException('Invalid email format');
        }
    }
    static validatePassword(password) {
        if (!password) {
            throw new common_1.BadRequestException('Password is required');
        }
        if (password.length < security_config_1.SecurityConfig.PASSWORD_MIN_LENGTH) {
            throw new common_1.BadRequestException(`Password must be at least ${security_config_1.SecurityConfig.PASSWORD_MIN_LENGTH} characters long`);
        }
        if (password.length > security_config_1.SecurityConfig.PASSWORD_MAX_LENGTH) {
            throw new common_1.BadRequestException(`Password must be less than ${security_config_1.SecurityConfig.PASSWORD_MAX_LENGTH} characters`);
        }
        if (security_config_1.SecurityConfig.PASSWORD_REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
            throw new common_1.BadRequestException('Password must contain at least one uppercase letter');
        }
        if (security_config_1.SecurityConfig.PASSWORD_REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
            throw new common_1.BadRequestException('Password must contain at least one lowercase letter');
        }
        if (security_config_1.SecurityConfig.PASSWORD_REQUIRE_NUMBERS && !/\d/.test(password)) {
            throw new common_1.BadRequestException('Password must contain at least one number');
        }
        if (security_config_1.SecurityConfig.PASSWORD_REQUIRE_SPECIAL_CHARS && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            throw new common_1.BadRequestException('Password must contain at least one special character');
        }
    }
    static validateName(name, fieldName) {
        if (!name) {
            throw new common_1.BadRequestException(`${fieldName} is required`);
        }
        if (name.length < security_config_1.SecurityConfig.NAME_MIN_LENGTH) {
            throw new common_1.BadRequestException(`${fieldName} must be at least ${security_config_1.SecurityConfig.NAME_MIN_LENGTH} characters long`);
        }
        if (name.length > security_config_1.SecurityConfig.NAME_MAX_LENGTH) {
            throw new common_1.BadRequestException(`${fieldName} must be less than ${security_config_1.SecurityConfig.NAME_MAX_LENGTH} characters`);
        }
        const nameRegex = /^[a-zA-Z\s'-]+$/;
        if (!nameRegex.test(name)) {
            throw new common_1.BadRequestException(`${fieldName} contains invalid characters`);
        }
    }
    static validateDepartment(department) {
        if (department && department.length > security_config_1.SecurityConfig.DEPARTMENT_MAX_LENGTH) {
            throw new common_1.BadRequestException(`Department must be less than ${security_config_1.SecurityConfig.DEPARTMENT_MAX_LENGTH} characters`);
        }
    }
    static validateFmcId(fmcId) {
        if (fmcId && fmcId.length > security_config_1.SecurityConfig.FMC_ID_MAX_LENGTH) {
            throw new common_1.BadRequestException(`FMC ID must be less than ${security_config_1.SecurityConfig.FMC_ID_MAX_LENGTH} characters`);
        }
    }
    static sanitizeString(input) {
        return input
            .trim()
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/javascript:/gi, '')
            .replace(/on\w+\s*=/gi, '')
            .replace(/['";]/gi, '');
    }
    static validatePhoneNumber(phoneNumber) {
        if (phoneNumber && phoneNumber.length > 20) {
            throw new common_1.BadRequestException('Phone number is too long');
        }
        if (phoneNumber && !/^\+?[\d\s-()]+$/.test(phoneNumber)) {
            throw new common_1.BadRequestException('Invalid phone number format');
        }
    }
}
exports.ValidationUtils = ValidationUtils;
//# sourceMappingURL=validation.utils.js.map