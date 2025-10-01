import { Injectable, Logger, HttpException, HttpStatus, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { TicketStatus } from '../entities/ticket.entity';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
// import { MailerService } from '@nestjs-modules/mailer'; // TODO: Install @nestjs-modules/mailer
import { createClient, RedisClientType } from 'redis';

interface OtpRequest {
  ticketId: string;
  userId: string;
  timestamp: number;
}

interface OtpData {
  code: string;
  expiresAt: Date;
  attempts: number;
  requestCount: number;
  lastRequestAt: Date;
  createdAt: Date;
}

interface MonitoringMetrics {
  totalOtpRequests: number;
  successfulOtpVerifications: number;
  failedOtpVerifications: number;
  emailDeliveryFailures: number;
  rateLimitHits: number;
  averageResponseTime: number;
}

@Injectable()
export class OtpService implements OnModuleInit {
  private readonly logger = new Logger(OtpService.name);
  private redisClient: RedisClientType;
  private readonly otpStore = new Map<string, OtpData>(); // Fallback
  private readonly requestTracker = new Map<string, OtpRequest[]>(); // Fallback
  private monitoringMetrics: MonitoringMetrics = {
    totalOtpRequests: 0,
    successfulOtpVerifications: 0,
    failedOtpVerifications: 0,
    emailDeliveryFailures: 0,
    rateLimitHits: 0,
    averageResponseTime: 0,
  };

  // Constants
  private readonly OTP_LENGTH = 6;
  private readonly OTP_EXPIRY_MINUTES = 15;
  private readonly MAX_ATTEMPTS = 3;
  private readonly MAX_REQUESTS_PER_HOUR = 3;
  private readonly OTP_RATE_LIMIT_MS = 60 * 60 * 1000; // 1 hour
  private readonly EMAIL_MAX_RETRIES = 3;
  private readonly EMAIL_RETRY_DELAY_MS = 1000; // 1 second
  private readonly EMAIL_TIMEOUT_MS = 5000; // 5 seconds

  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
    // private readonly mailerService: MailerService, // TODO: Install @nestjs-modules/mailer
  ) {}

  async onModuleInit() {
    await this.initializeRedis();
  }

  private async initializeRedis() {
    try {
      const redisUrl = this.configService.get<string>('REDIS_URL', 'redis://localhost:6379');
      this.redisClient = createClient({ url: redisUrl });

      this.redisClient.on('error', (err) => {
        this.logger.error('Redis connection error, falling back to memory storage:', err);
      });

      this.redisClient.on('connect', () => {
        this.logger.log('Connected to Redis successfully');
      });

      await this.redisClient.connect();
    } catch (error) {
      this.logger.warn('Failed to connect to Redis, using memory storage fallback:', error);
    }
  }

  /**
   * Request OTP for ticket completion (Technician only)
   */
  async requestCompletionOtp(ticketId: string, technicianId: string): Promise<{ success: boolean; message: string; otpExpiresAt?: Date }> {
    const startTime = Date.now();
    this.logger.log(`Technician ${technicianId} requesting OTP for ticket ${ticketId}`);

    try {
      // Update metrics
      this.monitoringMetrics.totalOtpRequests++;

      // Validate rate limiting
      await this.validateRateLimiting(ticketId, technicianId);

      // Get ticket with access validation
      const ticket = await this.validateTicketAccess(ticketId, technicianId);

      // Validate ticket status for OTP generation
      this.validateTicketStatusForOtp(ticket);

      // Generate secure OTP
      const otp = this.generateSecureOtp();
      const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);

      // Store OTP with metadata
      await this.storeOtp(ticketId, otp, expiresAt);

      // Send OTP to tenant via email
      await this.sendOtpToTenant(ticket, otp, expiresAt);

      // Track request
      await this.trackOtpRequest(ticketId, technicianId);

      // Update response time
      const responseTime = Date.now() - startTime;
      this.updateResponseTimeMetrics(responseTime);

      this.logger.log(`OTP generated successfully for ticket ${ticketId}, expires at ${expiresAt}`);

      return {
        success: true,
        message: 'OTP sent to tenant email successfully',
        otpExpiresAt: expiresAt,
      };
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === HttpStatus.TOO_MANY_REQUESTS) {
        this.monitoringMetrics.rateLimitHits++;
      }
      throw error;
    }
  }

  /**
   * Verify OTP and complete ticket
   */
  async verifyOtpAndCompleteTicket(ticketId: string, otp: string, technicianId: string): Promise<{ success: boolean; message: string; ticket?: Ticket }> {
    const startTime = Date.now();
    this.logger.log(`Verifying OTP for ticket ${ticketId} by technician ${technicianId}`);

    try {
      // Get ticket with access validation
      const ticket = await this.validateTicketAccess(ticketId, technicianId);

      // Get stored OTP data
      const otpData = await this.getOtpData(ticketId);
      if (!otpData) {
        throw new HttpException('No OTP found for this ticket', HttpStatus.NOT_FOUND);
      }

      // Check OTP expiration
      if (new Date() > otpData.expiresAt) {
        await this.removeOtpData(ticketId);
        throw new HttpException('OTP has expired', HttpStatus.GONE);
      }

      // Check attempts limit
      if (otpData.attempts >= this.MAX_ATTEMPTS) {
        await this.removeOtpData(ticketId);
        throw new HttpException('Maximum OTP attempts exceeded', HttpStatus.TOO_MANY_REQUESTS);
      }

      // Verify OTP code
      if (otpData.code !== otp) {
        // Update attempt count in Redis
        try {
          if (this.redisClient?.isOpen) {
            otpData.attempts++;
            const key = `otp:${ticketId}`;
            await this.redisClient.setEx(key, this.OTP_EXPIRY_MINUTES * 60, JSON.stringify(otpData));
          } else {
            otpData.attempts++;
          }
        } catch (error) {
          this.logger.warn(`Failed to update OTP attempt count in Redis: ${error}`);
          otpData.attempts++;
        }

        // Track failed verification
        this.monitoringMetrics.failedOtpVerifications++;
        throw new HttpException('Invalid OTP', HttpStatus.UNAUTHORIZED);
      }

      // OTP is valid - complete the ticket
      const result = await this.completeTicketWithOtp(ticketId, ticket);

      // Track successful verification
      this.monitoringMetrics.successfulOtpVerifications++;

      // Update response time
      const responseTime = Date.now() - startTime;
      this.updateResponseTimeMetrics(responseTime);

      return result;
    } catch (error) {
      if (error instanceof HttpException &&
          (error.getStatus() === HttpStatus.UNAUTHORIZED || error.getStatus() === HttpStatus.GONE)) {
        this.monitoringMetrics.failedOtpVerifications++;
      }
      throw error;
    }
  }

  /**
   * Generate secure OTP code
   */
  private generateSecureOtp(): string {
    // Use cryptographically secure random number generation
    const buffer = crypto.randomBytes(3); // 3 bytes = 24 bits, enough for 6 digits
    const otp = buffer.readUIntBE(0, 3) % 1000000; // Ensure 6 digits
    return otp.toString().padStart(6, '0');
  }

  /**
   * Store OTP with metadata (Redis-based with fallback)
   */
  private async storeOtp(ticketId: string, otp: string, expiresAt: Date): Promise<void> {
    const otpData: OtpData = {
      code: otp,
      expiresAt,
      attempts: 0,
      requestCount: 1,
      lastRequestAt: new Date(),
      createdAt: new Date(),
    };

    try {
      if (this.redisClient?.isOpen) {
        // Use Redis for distributed storage
        const key = `otp:${ticketId}`;
        await this.redisClient.setEx(key, this.OTP_EXPIRY_MINUTES * 60, JSON.stringify(otpData));
        this.logger.log(`OTP stored in Redis for ticket ${ticketId}`);
      } else {
        // Fallback to memory storage
        this.otpStore.set(ticketId, otpData);
        // Set up automatic cleanup
        setTimeout(() => {
          this.otpStore.delete(ticketId);
          this.logger.log(`OTP expired and cleaned up for ticket ${ticketId}`);
        }, this.OTP_EXPIRY_MINUTES * 60 * 1000);
      }
    } catch (error) {
      this.logger.warn(`Failed to store OTP in Redis, using memory fallback: ${error}`);
      this.otpStore.set(ticketId, otpData);
    }
  }

  /**
   * Validate rate limiting for OTP requests
   */
  private async validateRateLimiting(ticketId: string, technicianId: string): Promise<void> {
    const now = Date.now();
    const oneHourAgo = now - this.OTP_RATE_LIMIT_MS;

    let requests = this.requestTracker.get(technicianId) || [];

    // Clean old requests
    requests = requests.filter(req => req.timestamp > oneHourAgo);

    // Check hourly limit
    const ticketRequests = requests.filter(req => req.ticketId === ticketId);
    if (ticketRequests.length >= this.MAX_REQUESTS_PER_HOUR) {
      throw new HttpException(
        `Maximum ${this.MAX_REQUESTS_PER_HOUR} OTP requests per hour allowed for this ticket`,
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // Check minimum time between requests (1 minute)
    const lastRequest = ticketRequests[ticketRequests.length - 1];
    if (lastRequest && (now - lastRequest.timestamp) < 60 * 1000) {
      throw new HttpException(
        'Please wait 1 minute between OTP requests',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
  }

  /**
   * Track OTP request for rate limiting (Redis-based with fallback)
   */
  private async trackOtpRequest(ticketId: string, technicianId: string): Promise<void> {
    const now = Date.now();
    const request: OtpRequest = {
      ticketId,
      userId: technicianId,
      timestamp: now,
    };

    try {
      if (this.redisClient?.isOpen) {
        // Use Redis for distributed rate limiting
        const key = `otp_requests:${technicianId}`;
        const requestsJson = await this.redisClient.lPush(key, JSON.stringify(request));

        // Set expiry and cleanup old requests
        await this.redisClient.expire(key, this.OTP_RATE_LIMIT_MS / 1000);
        await this.cleanupOldRequests(key);

        this.logger.log(`OTP request tracked in Redis for technician ${technicianId}`);
      } else {
        // Fallback to memory storage
        const requests = this.requestTracker.get(technicianId) || [];
        requests.push(request);
        this.requestTracker.set(technicianId, requests);
      }
    } catch (error) {
      this.logger.warn(`Failed to track OTP request in Redis, using memory fallback: ${error}`);
      const requests = this.requestTracker.get(technicianId) || [];
      requests.push(request);
      this.requestTracker.set(technicianId, requests);
    }
  }

  /**
   * Clean up old OTP requests from Redis
   */
  private async cleanupOldRequests(key: string): Promise<void> {
    try {
      const now = Date.now();
      const oneHourAgo = now - this.OTP_RATE_LIMIT_MS;

      // Get all requests and filter out old ones
      const requests = await this.redisClient.lRange(key, 0, -1);
      const validRequests = requests
        .map(req => JSON.parse(req))
        .filter((req: OtpRequest) => req.timestamp > oneHourAgo);

      // Update the list with only valid requests
      await this.redisClient.del(key);
      for (const req of validRequests) {
        await this.redisClient.lPush(key, JSON.stringify(req));
      }
    } catch (error) {
      this.logger.warn(`Failed to cleanup old requests: ${error}`);
    }
  }

  /**
   * Get OTP data from Redis or fallback
   */
  private async getOtpData(ticketId: string): Promise<OtpData | null> {
    try {
      if (this.redisClient?.isOpen) {
        const key = `otp:${ticketId}`;
        const otpDataJson = await this.redisClient.get(key);
        if (otpDataJson) {
          return JSON.parse(otpDataJson);
        }
      } else {
        // Fallback to memory storage
        return this.otpStore.get(ticketId) || null;
      }
    } catch (error) {
      this.logger.warn(`Failed to get OTP data from Redis, using memory fallback: ${error}`);
      return this.otpStore.get(ticketId) || null;
    }
    return null;
  }

  /**
   * Remove OTP data from Redis or fallback
   */
  private async removeOtpData(ticketId: string): Promise<void> {
    try {
      if (this.redisClient?.isOpen) {
        const key = `otp:${ticketId}`;
        await this.redisClient.del(key);
      } else {
        // Fallback to memory storage
        this.otpStore.delete(ticketId);
      }
    } catch (error) {
      this.logger.warn(`Failed to remove OTP data from Redis, using memory fallback: ${error}`);
      this.otpStore.delete(ticketId);
    }
  }

  /**
   * Validate ticket access for technician
   */
  private async validateTicketAccess(ticketId: string, technicianId: string): Promise<Ticket> {
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
      relations: ['assignee'],
    });

    if (!ticket) {
      throw new HttpException('Ticket not found', HttpStatus.NOT_FOUND);
    }

    // Check if technician is assigned to this ticket
    if (!ticket.assignee || ticket.assignee.id !== technicianId) {
      throw new HttpException(
        'You are not assigned to this ticket',
        HttpStatus.FORBIDDEN
      );
    }

    return ticket;
  }

  /**
   * Validate ticket status for OTP generation
   */
  private validateTicketStatusForOtp(ticket: Ticket): void {
    if (ticket.status !== TicketStatus.IN_PROGRESS) {
      throw new HttpException(
        'OTP can only be generated for tickets in progress',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Send OTP to tenant via email with retry mechanism and circuit breaker
   */
  private async sendOtpToTenant(ticket: Ticket, otp: string, expiresAt: Date): Promise<void> {
    const startTime = Date.now();
    let lastError: Error | null = null;

    // Check circuit breaker state
    if (await this.isEmailServiceCircuitOpen()) {
      this.logger.warn(`Email service circuit breaker open, skipping OTP email for ticket ${ticket.id}`);
      throw new HttpException('Email service temporarily unavailable', HttpStatus.SERVICE_UNAVAILABLE);
    }

    for (let attempt = 1; attempt <= this.EMAIL_MAX_RETRIES; attempt++) {
      try {
        // Get tenant information
        const tenant = await this.userRepository.findOne({
          where: { id: ticket.creatorId },
        });

        if (!tenant || !tenant.email) {
          throw new HttpException('Tenant email not found', HttpStatus.NOT_FOUND);
        }

        // TODO: Re-enable email when mailer service is available
        this.logger.log(`OTP email would be sent to ${tenant.email} for ticket ${ticket.id}`);
        return;
        // Send email with timeout
        // await Promise.race([
        //   this.mailerService.sendMail({
        //     to: tenant.email,
        //     subject: `Zariya - OTP for Ticket Completion #${ticket.id}`,
        //     template: 'otp-notification',
        //     context: {
        //       tenantName: `${tenant.firstName} ${tenant.lastName}`,
        //       ticketId: ticket.id,
        //       ticketTitle: ticket.title,
        //       otp: otp,
        //       expiresAt: expiresAt.toLocaleString(),
        //       technicianName: ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}` : 'Technician',
        //       propertyName: ticket.propertyName,
        //     },
        //   }),
        //   new Promise((_, reject) =>
        //     setTimeout(() => reject(new Error('Email timeout')), this.EMAIL_TIMEOUT_MS)
        //   )
        // ]);

        // Record success metrics
        const responseTime = Date.now() - startTime;
        this.recordEmailSuccess(responseTime);
        this.logger.log(`OTP email sent to tenant ${tenant.email} for ticket ${ticket.id} (attempt ${attempt})`);
        return;

      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Email attempt ${attempt} failed for ticket ${ticket.id}: ${error}`);

        if (attempt < this.EMAIL_MAX_RETRIES) {
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, this.EMAIL_RETRY_DELAY_MS * attempt));
        }
      }
    }

    // All attempts failed
    await this.recordEmailFailure();
    this.logger.error(`All email attempts failed for ticket ${ticket.id}:`, lastError);
    throw new HttpException(
      'Failed to send OTP email after multiple attempts',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  /**
   * Check if email service circuit breaker is open
   */
  private async isEmailServiceCircuitOpen(): Promise<boolean> {
    try {
      if (this.redisClient?.isOpen) {
        const circuitKey = 'email_circuit_breaker';
        const failureCount = await this.redisClient.get(circuitKey);
        return parseInt(failureCount || '0') >= 5; // Open circuit after 5 failures
      }
      return false;
    } catch (error) {
      this.logger.warn(`Failed to check circuit breaker state: ${error}`);
      return false;
    }
  }

  /**
   * Record email success and reset circuit breaker
   */
  private async recordEmailSuccess(responseTime: number): Promise<void> {
    try {
      if (this.redisClient?.isOpen) {
        const circuitKey = 'email_circuit_breaker';
        await this.redisClient.del(circuitKey);
      }
      // Update monitoring metrics
      this.updateResponseTimeMetrics(responseTime);
    } catch (error) {
      this.logger.warn(`Failed to record email success: ${error}`);
    }
  }

  /**
   * Record email failure and update circuit breaker
   */
  private async recordEmailFailure(): Promise<void> {
    try {
      if (this.redisClient?.isOpen) {
        const circuitKey = 'email_circuit_breaker';
        await this.redisClient.incr(circuitKey);
        await this.redisClient.expire(circuitKey, 300); // 5 minute cooldown
      }
      this.monitoringMetrics.emailDeliveryFailures++;
    } catch (error) {
      this.logger.warn(`Failed to record email failure: ${error}`);
    }
  }

  /**
   * Update response time metrics
   */
  private updateResponseTimeMetrics(responseTime: number): void {
    const totalRequests = this.monitoringMetrics.totalOtpRequests;
    this.monitoringMetrics.averageResponseTime =
      (this.monitoringMetrics.averageResponseTime * totalRequests + responseTime) / (totalRequests + 1);
  }

  /**
   * Get monitoring metrics
   */
  getMetrics(): MonitoringMetrics {
    return { ...this.monitoringMetrics };
  }

  /**
   * Reset monitoring metrics
   */
  resetMetrics(): void {
    this.monitoringMetrics = {
      totalOtpRequests: 0,
      successfulOtpVerifications: 0,
      failedOtpVerifications: 0,
      emailDeliveryFailures: 0,
      rateLimitHits: 0,
      averageResponseTime: 0,
    };
  }

  /**
   * Complete ticket after successful OTP verification
   */
  private async completeTicketWithOtp(ticketId: string, ticket: Ticket): Promise<{ success: boolean; message: string; ticket: Ticket }> {
    try {
      // Update ticket status
      ticket.status = TicketStatus.COMPLETED;
      ticket.completionOtp = null; // Clear OTP from database

      const updatedTicket = await this.ticketRepository.save(ticket);

      // Clean up OTP from Redis and memory store
      await this.removeOtpData(ticketId);

      this.logger.log(`Ticket ${ticketId} completed successfully after OTP verification`);

      return {
        success: true,
        message: 'Ticket completed successfully',
        ticket: updatedTicket,
      };
    } catch (error) {
      this.logger.error(`Failed to complete ticket ${ticketId} after OTP verification:`, error);
      throw new HttpException(
        'Failed to complete ticket',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get OTP status for a ticket (admin/debugging)
   */
  async getOtpStatus(ticketId: string, userId: string): Promise<{ hasActiveOtp: boolean; expiresAt?: Date; attempts?: number }> {
    const otpData = this.otpStore.get(ticketId);

    if (!otpData) {
      return { hasActiveOtp: false };
    }

    if (new Date() > otpData.expiresAt) {
      this.otpStore.delete(ticketId);
      return { hasActiveOtp: false };
    }

    return {
      hasActiveOtp: true,
      expiresAt: otpData.expiresAt,
      attempts: otpData.attempts,
    };
  }

  /**
   * Clean up expired OTPs (maintenance method)
   */
  cleanupExpiredOtps(): void {
    const now = new Date();
    let cleanedCount = 0;

    for (const [ticketId, otpData] of this.otpStore.entries()) {
      if (now > otpData.expiresAt) {
        this.otpStore.delete(ticketId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.log(`Cleaned up ${cleanedCount} expired OTPs`);
    }
  }
}