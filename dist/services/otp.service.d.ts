import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
interface MonitoringMetrics {
    totalOtpRequests: number;
    successfulOtpVerifications: number;
    failedOtpVerifications: number;
    emailDeliveryFailures: number;
    rateLimitHits: number;
    averageResponseTime: number;
}
export declare class OtpService implements OnModuleInit {
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly configService;
    private readonly mailerService;
    private readonly logger;
    private redisClient;
    private readonly otpStore;
    private readonly requestTracker;
    private monitoringMetrics;
    private readonly OTP_LENGTH;
    private readonly OTP_EXPIRY_MINUTES;
    private readonly MAX_ATTEMPTS;
    private readonly MAX_REQUESTS_PER_HOUR;
    private readonly OTP_RATE_LIMIT_MS;
    private readonly EMAIL_MAX_RETRIES;
    private readonly EMAIL_RETRY_DELAY_MS;
    private readonly EMAIL_TIMEOUT_MS;
    constructor(ticketRepository: Repository<Ticket>, userRepository: Repository<User>, configService: ConfigService, mailerService: MailerService);
    onModuleInit(): Promise<void>;
    private initializeRedis;
    requestCompletionOtp(ticketId: string, technicianId: string): Promise<{
        success: boolean;
        message: string;
        otpExpiresAt?: Date;
    }>;
    verifyOtpAndCompleteTicket(ticketId: string, otp: string, technicianId: string): Promise<{
        success: boolean;
        message: string;
        ticket?: Ticket;
    }>;
    private generateSecureOtp;
    private storeOtp;
    private validateRateLimiting;
    private trackOtpRequest;
    private cleanupOldRequests;
    private getOtpData;
    private removeOtpData;
    private validateTicketAccess;
    private validateTicketStatusForOtp;
    private sendOtpToTenant;
    private isEmailServiceCircuitOpen;
    private recordEmailSuccess;
    private recordEmailFailure;
    private updateResponseTimeMetrics;
    getMetrics(): MonitoringMetrics;
    resetMetrics(): void;
    private completeTicketWithOtp;
    getOtpStatus(ticketId: string, userId: string): Promise<{
        hasActiveOtp: boolean;
        expiresAt?: Date;
        attempts?: number;
    }>;
    cleanupExpiredOtps(): void;
}
export {};
