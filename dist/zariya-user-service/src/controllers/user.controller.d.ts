import { UserService } from '../services/user.service';
import { PasswordResetService } from '../services/password-reset.service';
import { EmailVerificationService } from '../services/email-verification.service';
import { AuthLoggerService } from '../services/auth-logger.service';
import { RegisterDto } from '../dto/register.dto';
import { FirebaseTokenDto } from '../dto/login.dto';
import { RequestPasswordResetDto, ResetPasswordDto } from '../dto/password-reset.dto';
import { AuthResponseDto, UserProfileDto } from '../dto/auth-response.dto';
export declare class UserController {
    private readonly userService;
    private readonly passwordResetService;
    private readonly emailVerificationService;
    private readonly authLoggerService;
    constructor(userService: UserService, passwordResetService: PasswordResetService, emailVerificationService: EmailVerificationService, authLoggerService: AuthLoggerService);
    register(registerDto: RegisterDto): Promise<AuthResponseDto>;
    login(firebaseTokenDto: FirebaseTokenDto): Promise<AuthResponseDto>;
    refreshToken(refreshToken: string): Promise<{
        accessToken: string;
    }>;
    getProfile(req: any): Promise<UserProfileDto>;
    updateProfile(req: any, updateData: any): Promise<UserProfileDto>;
    deactivateUser(userId: string): Promise<void>;
    sendEmailVerification(email: string): Promise<void>;
    verifyEmail(token: string, ipAddress: string, userAgent: string): Promise<void>;
    requestPasswordReset(requestDto: RequestPasswordResetDto, ipAddress: string, userAgent: string): Promise<void>;
    resetPassword(resetDto: ResetPasswordDto, ipAddress: string, userAgent: string): Promise<void>;
}
