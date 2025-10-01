import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '../entities/user.entity';
import { PasswordReset } from '../entities/password-reset.entity';
import { RequestPasswordResetDto, ResetPasswordDto } from '../dto/password-reset.dto';
import { AuthLoggerService } from './auth-logger.service';
export declare class PasswordResetService {
    private readonly userRepository;
    private readonly passwordResetRepository;
    private readonly jwtService;
    private readonly configService;
    private readonly dataSource;
    private readonly authLoggerService;
    private readonly RESET_TOKEN_EXPIRY;
    constructor(userRepository: Repository<User>, passwordResetRepository: Repository<PasswordReset>, jwtService: JwtService, configService: ConfigService, dataSource: DataSource, authLoggerService: AuthLoggerService);
    requestPasswordReset(requestDto: RequestPasswordResetDto, ipAddress?: string, userAgent?: string): Promise<void>;
    resetPassword(resetDto: ResetPasswordDto, ipAddress?: string, userAgent?: string): Promise<void>;
    validateResetToken(token: string): Promise<boolean>;
    cleanupExpiredTokens(): Promise<void>;
}
