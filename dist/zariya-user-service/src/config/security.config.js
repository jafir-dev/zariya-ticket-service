"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityConfig = void 0;
const common_1 = require("@nestjs/common");
let SecurityConfig = class SecurityConfig {
};
exports.SecurityConfig = SecurityConfig;
SecurityConfig.JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
SecurityConfig.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
SecurityConfig.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
SecurityConfig.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
SecurityConfig.RATE_LIMIT_WINDOW = 60;
SecurityConfig.RATE_LIMIT_MAX_REQUESTS = 100;
SecurityConfig.PASSWORD_MIN_LENGTH = 8;
SecurityConfig.PASSWORD_MAX_LENGTH = 128;
SecurityConfig.PASSWORD_REQUIRE_UPPERCASE = true;
SecurityConfig.PASSWORD_REQUIRE_LOWERCASE = true;
SecurityConfig.PASSWORD_REQUIRE_NUMBERS = true;
SecurityConfig.PASSWORD_REQUIRE_SPECIAL_CHARS = true;
SecurityConfig.EMAIL_MAX_LENGTH = 254;
SecurityConfig.NAME_MIN_LENGTH = 2;
SecurityConfig.NAME_MAX_LENGTH = 50;
SecurityConfig.DEPARTMENT_MAX_LENGTH = 100;
SecurityConfig.FMC_ID_MAX_LENGTH = 100;
SecurityConfig.SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'self'",
};
SecurityConfig.CORS_ORIGINS = process.env.CORS_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:8080',
];
SecurityConfig.SESSION_TIMEOUT = 30 * 60 * 1000;
SecurityConfig.MAX_CONCURRENT_SESSIONS = 3;
SecurityConfig.FIREBASE_SECURITY_RULES = {
    passwordPolicy: {
        minLength: 8,
        maxLength: 128,
        requireUpper: true,
        requireLower: true,
        requireNumbers: true,
        requireSpecialChars: true,
    },
};
SecurityConfig.DATABASE_CONNECTION_TIMEOUT = 30000;
SecurityConfig.DATABASE_QUERY_TIMEOUT = 10000;
SecurityConfig.DATABASE_MAX_CONNECTIONS = 100;
exports.SecurityConfig = SecurityConfig = __decorate([
    (0, common_1.Injectable)()
], SecurityConfig);
//# sourceMappingURL=security.config.js.map