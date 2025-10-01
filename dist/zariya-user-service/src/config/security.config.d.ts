export declare class SecurityConfig {
    static readonly JWT_SECRET: string;
    static readonly JWT_REFRESH_SECRET: string;
    static readonly JWT_EXPIRES_IN: string;
    static readonly JWT_REFRESH_EXPIRES_IN: string;
    static readonly RATE_LIMIT_WINDOW = 60;
    static readonly RATE_LIMIT_MAX_REQUESTS = 100;
    static readonly PASSWORD_MIN_LENGTH = 8;
    static readonly PASSWORD_MAX_LENGTH = 128;
    static readonly PASSWORD_REQUIRE_UPPERCASE = true;
    static readonly PASSWORD_REQUIRE_LOWERCASE = true;
    static readonly PASSWORD_REQUIRE_NUMBERS = true;
    static readonly PASSWORD_REQUIRE_SPECIAL_CHARS = true;
    static readonly EMAIL_MAX_LENGTH = 254;
    static readonly NAME_MIN_LENGTH = 2;
    static readonly NAME_MAX_LENGTH = 50;
    static readonly DEPARTMENT_MAX_LENGTH = 100;
    static readonly FMC_ID_MAX_LENGTH = 100;
    static readonly SECURITY_HEADERS: {
        'X-Content-Type-Options': string;
        'X-Frame-Options': string;
        'X-XSS-Protection': string;
        'Strict-Transport-Security': string;
        'Content-Security-Policy': string;
    };
    static readonly CORS_ORIGINS: string[];
    static readonly SESSION_TIMEOUT: number;
    static readonly MAX_CONCURRENT_SESSIONS = 3;
    static readonly FIREBASE_SECURITY_RULES: {
        passwordPolicy: {
            minLength: number;
            maxLength: number;
            requireUpper: boolean;
            requireLower: boolean;
            requireNumbers: boolean;
            requireSpecialChars: boolean;
        };
    };
    static readonly DATABASE_CONNECTION_TIMEOUT = 30000;
    static readonly DATABASE_QUERY_TIMEOUT = 10000;
    static readonly DATABASE_MAX_CONNECTIONS = 100;
}
