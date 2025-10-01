import { Test, TestingModule } from '@nestjs/testing';
import { OtpService } from './otp.service';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';

describe('OtpService', () => {
  let service: OtpService;
  let mailerService: MailerService;
  let configService: ConfigService;

  const mockMailerService = {
    sendMail: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        'app.otpLength': 6,
        'app.otpExpiryMinutes': 15,
        'app.otpMaxAttempts': 3,
        'app.otpRateLimitMinutes': 1,
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OtpService,
        {
          provide: MailerService,
          useValue: mockMailerService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<OtpService>(OtpService);
    mailerService = module.get<MailerService>(MailerService);
    configService = module.get<ConfigService>(ConfigService);

    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('OTP Generation', () => {
    it('should generate a 6-digit OTP', () => {
      const otp = service['generateOtp']();
      expect(otp).toHaveLength(6);
      expect(/^\d{6}$/.test(otp)).toBe(true);
    });

    it('should generate unique OTPs', () => {
      const otp1 = service['generateOtp']();
      const otp2 = service['generateOtp']();
      expect(otp1).not.toBe(otp2);
    });

    it('should generate cryptographically secure OTPs', () => {
      // Test that we're not getting predictable sequences
      const otps = Array.from({ length: 100 }, () => service['generateOtp']());
      const uniqueOtps = new Set(otps);
      expect(uniqueOtps.size).toBeGreaterThan(90); // At least 90% unique
    });
  });

  describe('OTP Storage', () => {
    it('should store OTP with expiration', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      const storedOtp = service['otpStore'].get(ticketId);
      expect(storedOtp).toBeDefined();
      expect(storedOtp.code).toBe(otp);
      expect(storedOtp.attempts).toBe(0);
      expect(storedOtp.expiresAt).toBeInstanceOf(Date);
    });

    it('should check if OTP exists', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      expect(service['hasOtp'](ticketId)).toBe(false);

      service['storeOtp'](ticketId, otp);
      expect(service['hasOtp'](ticketId)).toBe(true);
    });

    it('should retrieve stored OTP', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);
      const retrievedOtp = service['getOtp'](ticketId);

      expect(retrievedOtp.code).toBe(otp);
    });

    it('should remove OTP from storage', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);
      expect(service['hasOtp'](ticketId)).toBe(true);

      service['removeOtp'](ticketId);
      expect(service['hasOtp'](ticketId)).toBe(false);
    });

    it('should return null for non-existent OTP', () => {
      const result = service['getOtp']('non-existent');
      expect(result).toBeNull();
    });
  });

  describe('OTP Validation', () => {
    it('should validate correct OTP', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      const isValid = service['validateOtp'](ticketId, otp);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect OTP', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      const isValid = service['validateOtp'](ticketId, '654321');
      expect(isValid).toBe(false);
    });

    it('should handle non-existent OTP', () => {
      const isValid = service['validateOtp']('non-existent', '123456');
      expect(isValid).toBe(false);
    });

    it('should increment attempts on failed validation', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      service['validateOtp'](ticketId, 'wrong');
      const storedOtp = service['getOtp'](ticketId);

      expect(storedOtp.attempts).toBe(1);
    });

    it('should handle max attempts exceeded', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      // Simulate max attempts
      for (let i = 0; i < 3; i++) {
        service['validateOtp'](ticketId, 'wrong');
      }

      const isValid = service['validateOtp'](ticketId, otp);
      expect(isValid).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limiting between requests', () => {
      const ticketId = 'ticket-123';

      // First request should succeed
      const firstResult = service['checkRateLimit'](ticketId);
      expect(firstResult.allowed).toBe(true);

      // Immediate second request should be blocked
      const secondResult = service['checkRateLimit'](ticketId);
      expect(secondResult.allowed).toBe(false);
    });

    it('should allow requests after rate limit window', () => {
      const ticketId = 'ticket-123';

      // First request
      service['checkRateLimit'](ticketId);

      // Simulate time passing (manually update the timestamp)
      const timestamp = service['rateLimitStore'].get(ticketId);
      timestamp.timestamp = new Date(Date.now() - 2 * 60 * 1000); // 2 minutes ago

      // Second request should now be allowed
      const result = service['checkRateLimit'](ticketId);
      expect(result.allowed).toBe(true);
    });
  });

  describe('OTP Expiration', () => {
    it('should reject expired OTP', () => {
      const ticketId = 'ticket-123';
      const otp = '123456';

      service['storeOtp'](ticketId, otp);

      // Manually set expiration to past
      const storedOtp = service['getOtp'](ticketId);
      storedOtp.expiresAt = new Date(Date.now() - 1000); // 1 second ago

      const isValid = service['validateOtp'](ticketId, otp);
      expect(isValid).toBe(false);
    });

    it('should clean up expired OTPs', () => {
      const ticketId1 = 'ticket-123';
      const ticketId2 = 'ticket-456';

      // Store two OTPs
      service['storeOtp'](ticketId1, '123456');
      service['storeOtp'](ticketId2, '654321');

      // Expire one
      const storedOtp = service['getOtp'](ticketId1);
      storedOtp.expiresAt = new Date(Date.now() - 1000);

      // Clean up
      service['cleanupExpiredOtps']();

      // Check cleanup results
      expect(service['hasOtp'](ticketId1)).toBe(false);
      expect(service['hasOtp'](ticketId2)).toBe(true);
    });
  });

  describe('Email Notification', () => {
    it('should send OTP email with correct template', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockResolvedValue({});

      await service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData);

      expect(mockMailerService.sendMail).toHaveBeenCalledWith({
        to: tenantEmail,
        subject: 'OTP for Ticket Completion - Zariya Facility Management',
        template: 'otp-notification',
        context: {
          otp,
          ticketId,
          tenantName: ticketData.tenantName,
          ticketTitle: ticketData.title,
          propertyName: ticketData.propertyName,
          technicianName: ticketData.technicianName,
          expiresAt: expect.any(String),
        },
      });
    });

    it('should handle email sending errors', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockRejectedValue(new Error('Email failed'));

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });
  });

  describe('Request Completion OTP', () => {
    it('should successfully request OTP', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        description: 'Test description',
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        property: {
          name: 'Test Property',
          unitNumber: '101',
        },
        tenant: {
          id: 'tenant-123',
          name: 'John Doe',
          email: 'tenant@example.com',
        },
        assignedTechnicianId: technicianId,
      };

      mockMailerService.sendMail.mockResolvedValue({});

      const result = await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      expect(result.success).toBe(true);
      expect(result.message).toContain('OTP sent successfully');
      expect(result.otpExpiresAt).toBeInstanceOf(Date);
      expect(mockMailerService.sendMail).toHaveBeenCalled();
    });

    it('should reject request when technician is not assigned', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-456'; // Different technician
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: 'tech-123', // Different from requesting technician
      };

      await expect(
        service.requestCompletionOtp(ticketId, technicianId, ticketData)
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject request for invalid ticket status', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'COMPLETED', // Invalid status
        assignedTechnicianId: technicianId,
      };

      await expect(
        service.requestCompletionOtp(ticketId, technicianId, ticketData)
      ).rejects.toThrow(BadRequestException);
    });

    it('should enforce rate limiting', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: technicianId,
      };

      mockMailerService.sendMail.mockResolvedValue({});

      // First request should succeed
      await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      // Second request should be rate limited
      await expect(
        service.requestCompletionOtp(ticketId, technicianId, ticketData)
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('Verify OTP and Complete Ticket', () => {
    it('should successfully verify OTP and complete ticket', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const otp = '123456';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: technicianId,
      };

      // First, request OTP
      mockMailerService.sendMail.mockResolvedValue({});
      await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      // Then verify OTP
      const result = await service.verifyOtpAndCompleteTicket(
        ticketId,
        technicianId,
        otp,
        'Test completion notes'
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('Ticket completed successfully');
      expect(result.ticket.status).toBe('COMPLETED');
    });

    it('should reject invalid OTP', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';

      await expect(
        service.verifyOtpAndCompleteTicket(ticketId, technicianId, 'invalid', 'notes')
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should reject expired OTP', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const otp = '123456';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: technicianId,
      };

      // Request OTP
      mockMailerService.sendMail.mockResolvedValue({});
      await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      // Manually expire OTP
      const storedOtp = service['getOtp'](ticketId);
      storedOtp.expiresAt = new Date(Date.now() - 1000);

      // Try to verify
      await expect(
        service.verifyOtpAndCompleteTicket(ticketId, technicianId, otp, 'notes')
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should reject after max attempts', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const otp = '123456';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: technicianId,
      };

      // Request OTP
      mockMailerService.sendMail.mockResolvedValue({});
      await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      // Use max attempts
      for (let i = 0; i < 3; i++) {
        try {
          await service.verifyOtpAndCompleteTicket(ticketId, technicianId, 'wrong', 'notes');
        } catch (e) {
          // Expected to fail
        }
      }

      // Try with correct OTP - should still fail due to max attempts
      await expect(
        service.verifyOtpAndCompleteTicket(ticketId, technicianId, otp, 'notes')
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should handle ticket completion failure', async () => {
      const ticketId = 'ticket-123';
      const technicianId = 'tech-123';
      const otp = '123456';
      const ticketData = {
        id: ticketId,
        title: 'Test Ticket',
        status: 'IN_PROGRESS',
        assignedTechnicianId: technicianId,
      };

      // Mock ticket update to fail
      jest.spyOn(service, 'updateTicketStatus').mockRejectedValue(new Error('Update failed'));

      // Request OTP
      mockMailerService.sendMail.mockResolvedValue({});
      await service.requestCompletionOtp(ticketId, technicianId, ticketData);

      // Try to verify - should fail
      await expect(
        service.verifyOtpAndCompleteTicket(ticketId, technicianId, otp, 'notes')
      ).rejects.toThrow('Failed to complete ticket');
    });
  });

  // Enhanced Tests for Redis-based Features
  describe('Redis Integration', () => {
    let mockRedisClient: any;

    beforeEach(() => {
      mockRedisClient = {
        isOpen: true,
        setEx: jest.fn(),
        get: jest.fn(),
        del: jest.fn(),
        lPush: jest.fn(),
        lRange: jest.fn(),
        expire: jest.fn(),
        incr: jest.fn(),
        connect: jest.fn(),
        on: jest.fn(),
      };

      // Mock Redis client
      (service as any).redisClient = mockRedisClient;
    });

    describe('Redis OTP Storage', () => {
      it('should store OTP in Redis when available', async () => {
        const ticketId = 'ticket-123';
        const otp = '123456';
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        await service['storeOtp'](ticketId, otp, expiresAt);

        expect(mockRedisClient.setEx).toHaveBeenCalledWith(
          `otp:${ticketId}`,
          15 * 60,
          expect.stringContaining(otp)
        );
      });

      it('should fall back to memory storage when Redis fails', async () => {
        const ticketId = 'ticket-123';
        const otp = '123456';
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        mockRedisClient.setEx.mockRejectedValue(new Error('Redis error'));

        await service['storeOtp'](ticketId, otp, expiresAt);

        expect(service['otpStore'].get(ticketId)).toBeDefined();
      });

      it('should retrieve OTP from Redis when available', async () => {
        const ticketId = 'ticket-123';
        const otpData = {
          code: '123456',
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          attempts: 0,
          requestCount: 1,
          lastRequestAt: new Date(),
          createdAt: new Date(),
        };

        mockRedisClient.get.mockResolvedValue(JSON.stringify(otpData));

        const result = await service['getOtpData'](ticketId);

        expect(result).toEqual(otpData);
        expect(mockRedisClient.get).toHaveBeenCalledWith(`otp:${ticketId}`);
      });

      it('should remove OTP from Redis when available', async () => {
        const ticketId = 'ticket-123';

        await service['removeOtpData'](ticketId);

        expect(mockRedisClient.del).toHaveBeenCalledWith(`otp:${ticketId}`);
      });
    });

    describe('Distributed Rate Limiting', () => {
      it('should track OTP requests in Redis', async () => {
        const ticketId = 'ticket-123';
        const technicianId = 'tech-123';

        await service['trackOtpRequest'](ticketId, technicianId);

        expect(mockRedisClient.lPush).toHaveBeenCalledWith(
          `otp_requests:${technicianId}`,
          expect.stringContaining(ticketId)
        );
        expect(mockRedisClient.expire).toHaveBeenCalled();
      });

      it('should cleanup old requests from Redis', async () => {
        const key = 'otp_requests:tech-123';
        const oldRequest = JSON.stringify({
          ticketId: 'ticket-123',
          userId: 'tech-123',
          timestamp: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
        });
        const recentRequest = JSON.stringify({
          ticketId: 'ticket-456',
          userId: 'tech-123',
          timestamp: Date.now() - 30 * 60 * 1000, // 30 minutes ago
        });

        mockRedisClient.lRange.mockResolvedValue([oldRequest, recentRequest]);

        await service['cleanupOldRequests'](key);

        expect(mockRedisClient.del).toHaveBeenCalledWith(key);
        expect(mockRedisClient.lPush).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Email Service with Retry Mechanism', () => {
    it('should retry email sending on failure', async () => {
      const ticket = {
        id: 'ticket-123',
        creatorId: 'tenant-123',
        title: 'Test Ticket',
        propertyName: 'Test Property',
        assignee: { firstName: 'John', lastName: 'Doe' },
      };
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      // Mock first two attempts to fail, third to succeed
      mockMailerService.sendMail
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('SMTP error'))
        .mockResolvedValueOnce({});

      // Mock user repository
      jest.spyOn(service['userRepository'], 'findOne').mockResolvedValue({
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      } as any);

      // Mock circuit breaker to be closed
      jest.spyOn(service as any, 'isEmailServiceCircuitOpen').mockResolvedValue(false);

      await expect(service['sendOtpToTenant'](ticket, otp, expiresAt)).resolves.not.toThrow();
      expect(mockMailerService.sendMail).toHaveBeenCalledTimes(3);
    });

    it('should respect circuit breaker when open', async () => {
      const ticket = {
        id: 'ticket-123',
        creatorId: 'tenant-123',
        title: 'Test Ticket',
        propertyName: 'Test Property',
        assignee: { firstName: 'John', lastName: 'Doe' },
      };
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      // Mock circuit breaker to be open
      jest.spyOn(service as any, 'isEmailServiceCircuitOpen').mockResolvedValue(true);

      await expect(service['sendOtpToTenant'](ticket, otp, expiresAt))
        .rejects.toThrow('Email service temporarily unavailable');

      expect(mockMailerService.sendMail).not.toHaveBeenCalled();
    });

    it('should timeout email sending after configured duration', async () => {
      const ticket = {
        id: 'ticket-123',
        creatorId: 'tenant-123',
        title: 'Test Ticket',
        propertyName: 'Test Property',
        assignee: { firstName: 'John', lastName: 'Doe' },
      };
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      // Mock email service to hang
      mockMailerService.sendMail.mockImplementation(() =>
        new Promise(resolve => setTimeout(resolve, 10000)) // 10 seconds
      );

      // Mock user repository
      jest.spyOn(service['userRepository'], 'findOne').mockResolvedValue({
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      } as any);

      // Mock circuit breaker to be closed
      jest.spyOn(service as any, 'isEmailServiceCircuitOpen').mockResolvedValue(false);

      await expect(service['sendOtpToTenant'](ticket, otp, expiresAt))
        .rejects.toThrow('Email timeout');
    });
  });

  describe('Monitoring and Metrics', () => {
    it('should track total OTP requests', async () => {
      const initialMetrics = service.getMetrics();
      const initialCount = initialMetrics.totalOtpRequests;

      // Mock all dependencies to simulate successful request
      jest.spyOn(service as any, 'validateRateLimiting').mockResolvedValue();
      jest.spyOn(service as any, 'validateTicketAccess').mockResolvedValue({} as any);
      jest.spyOn(service as any, 'validateTicketStatusForOtp').mockReturnValue();
      jest.spyOn(service as any, 'storeOtp').mockResolvedValue();
      jest.spyOn(service as any, 'sendOtpToTenant').mockResolvedValue();
      jest.spyOn(service as any, 'trackOtpRequest').mockResolvedValue();

      await service.requestCompletionOtp('ticket-123', 'tech-123');

      const finalMetrics = service.getMetrics();
      expect(finalMetrics.totalOtpRequests).toBe(initialCount + 1);
    });

    it('should track successful and failed OTP verifications', async () => {
      const initialMetrics = service.getMetrics();

      // Mock dependencies for successful verification
      jest.spyOn(service as any, 'validateTicketAccess').mockResolvedValue({} as any);
      jest.spyOn(service as any, 'getOtpData').mockResolvedValue({
        code: '123456',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        attempts: 0,
      });
      jest.spyOn(service as any, 'completeTicketWithOtp').mockResolvedValue({
        success: true,
        message: 'Ticket completed',
        ticket: { status: 'COMPLETED' },
      });

      await service.verifyOtpAndCompleteTicket('ticket-123', '123456', 'tech-123');

      const finalMetrics = service.getMetrics();
      expect(finalMetrics.successfulOtpVerifications).toBe(initialMetrics.successfulOtpVerifications + 1);
    });

    it('should track email delivery failures', async () => {
      const initialMetrics = service.getMetrics();

      // Mock email service to fail
      mockMailerService.sendMail.mockRejectedValue(new Error('SMTP error'));
      jest.spyOn(service['userRepository'], 'findOne').mockResolvedValue({
        id: 'tenant-123',
        email: 'tenant@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
      } as any);
      jest.spyOn(service as any, 'isEmailServiceCircuitOpen').mockResolvedValue(false);

      try {
        await service['sendOtpToTenant']({
          id: 'ticket-123',
          creatorId: 'tenant-123',
          title: 'Test Ticket',
          propertyName: 'Test Property',
          assignee: { firstName: 'John', lastName: 'Doe' },
        } as any, '123456', new Date());
      } catch (error) {
        // Expected to fail
      }

      const finalMetrics = service.getMetrics();
      expect(finalMetrics.emailDeliveryFailures).toBe(initialMetrics.emailDeliveryFailures + 1);
    });

    it('should track rate limit hits', async () => {
      const initialMetrics = service.getMetrics();

      // Mock rate limiting to throw TOO_MANY_REQUESTS
      jest.spyOn(service as any, 'validateRateLimiting').mockRejectedValue(
        new (require('@nestjs/common').HttpException)('Rate limit exceeded', 429)
      );

      try {
        await service.requestCompletionOtp('ticket-123', 'tech-123');
      } catch (error) {
        // Expected to fail
      }

      const finalMetrics = service.getMetrics();
      expect(finalMetrics.rateLimitHits).toBe(initialMetrics.rateLimitHits + 1);
    });

    it('should reset metrics', () => {
      service['monitoringMetrics'].totalOtpRequests = 10;
      service['monitoringMetrics'].successfulOtpVerifications = 5;

      service.resetMetrics();

      const metrics = service.getMetrics();
      expect(metrics.totalOtpRequests).toBe(0);
      expect(metrics.successfulOtpVerifications).toBe(0);
    });
  });
});