import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { EmailVerification } from '../entities/email-verification.entity';
import { AuthLoggerService } from './auth-logger.service';
export declare class EmailVerificationService {
    private readonly userRepository;
    private readonly emailVerificationRepository;
    private readonly authLoggerService;
    private readonly VERIFICATION_TOKEN_EXPIRY;
    constructor(userRepository: Repository<User>, emailVerificationRepository: Repository<EmailVerification>, authLoggerService: AuthLoggerService);
    generateVerificationToken(userId: string): Promise<string>;
    verifyEmail(token: string, ipAddress?: string, userAgent?: string): Promise<void>;
    resendVerificationEmail(email: string): Promise<void>;
    validateVerificationToken(token: string): Promise<boolean>;
    cleanupExpiredTokens(): Promise<void>;
}
