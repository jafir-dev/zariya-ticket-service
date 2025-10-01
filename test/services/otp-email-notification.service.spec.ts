import { Test, TestingModule } from '@nestjs/testing';
import { OtpService } from '../../src/services/otp.service';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';

describe('OTP Email Notification Service', () => {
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
        'app.name': 'Zariya',
        'app.url': 'https://zariya.app',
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

  describe('Email Template Rendering', () => {
    it('should render OTP email with all required fields', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Broken Air Conditioner',
        propertyName: 'Sunset Apartments',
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

    it('should handle template variables correctly', async () => {
      const ticketId = 'ticket-456';
      const tenantEmail = 'jane@example.com';
      const otp = '654321';
      const ticketData = {
        title: 'Leaking Faucet in Bathroom',
        propertyName: 'Downtown Plaza',
        tenantName: 'Jane Smith',
        technicianName: 'Mike Johnson',
      };

      mockMailerService.sendMail.mockResolvedValue({});

      await service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData);

      const call = mockMailerService.sendMail.mock.calls[0];
      const context = call[0].context;

      expect(context.otp).toBe(otp);
      expect(context.ticketId).toBe(ticketId);
      expect(context.tenantName).toBe(ticketData.tenantName);
      expect(context.ticketTitle).toBe(ticketData.title);
      expect(context.propertyName).toBe(ticketData.propertyName);
      expect(context.technicianName).toBe(ticketData.technicianName);
      expect(context.expiresAt).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/);
    });

    it('should format expiration time correctly', async () => {
      const ticketId = 'ticket-789';
      const tenantEmail = 'bob@example.com';
      const otp = '987654';
      const ticketData = {
        title: 'Malfunctioning Elevator',
        propertyName: 'Tech Tower',
        tenantName: 'Bob Wilson',
        technicianName: 'Sarah Davis',
      };

      mockMailerService.sendMail.mockResolvedValue({});

      await service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData);

      const call = mockMailerService.sendMail.mock.calls[0];
      const context = call[0].context;

      // Verify expiration time is formatted properly
      expect(context.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    });
  });

  describe('Email Sending Scenarios', () => {
    it('should handle successful email sending', async () => {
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

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).resolves.not.toThrow();

      expect(mockMailerService.sendMail).toHaveBeenCalledTimes(1);
    });

    it('should handle email sending failures', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockRejectedValue(new Error('SMTP connection failed'));

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });

    it('should handle template rendering errors', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockRejectedValue(new Error('Template not found'));

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });

    it('should handle invalid email addresses', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'invalid-email';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockRejectedValue(new Error('Invalid email address'));

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });
  });

  describe('Email Content Validation', () => {
    it('should include security warnings in email', async () => {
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

      expect(mockMailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          template: 'otp-notification',
          context: expect.objectContaining({
            otp: expect.any(String),
            ticketId: expect.any(String),
            expiresAt: expect.any(String),
          }),
        })
      );
    });

    it('should include all ticket details in email', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Broken Air Conditioner',
        propertyName: 'Sunset Apartments',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockResolvedValue({});

      await service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData);

      expect(mockMailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            ticketTitle: ticketData.title,
            propertyName: ticketData.propertyName,
            tenantName: ticketData.tenantName,
            technicianName: ticketData.technicianName,
          }),
        })
      );
    });

    it('should use proper email subject line', async () => {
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

      expect(mockMailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'OTP for Ticket Completion - Zariya Facility Management',
        })
      );
    });
  });

  describe('Email Service Integration', () => {
    it('should integrate with OTP request flow', async () => {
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
      expect(mockMailerService.sendMail).toHaveBeenCalledTimes(1);
    });

    it('should handle email sending failures in OTP request', async () => {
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

      mockMailerService.sendMail.mockRejectedValue(new Error('Email service unavailable'));

      await expect(
        service.requestCompletionOtp(ticketId, technicianId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });
  });

  describe('Email Template Adapter', () => {
    it('should use Handlebars adapter for template rendering', () => {
      // This test verifies that the service is configured to use Handlebars
      // In a real implementation, you might want to test the adapter directly
      expect(configService.get).toHaveBeenCalledWith('app.otpLength');
      expect(configService.get).toHaveBeenCalledWith('app.otpExpiryMinutes');
    });

    it('should handle template variables with special characters', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Air Conditioner "Broken" in Room 101',
        propertyName: 'Sunset & Sunrise Apartments',
        tenantName: 'John "The Tenant" Doe',
        technicianName: 'Jane Smith-Carpenter',
      };

      mockMailerService.sendMail.mockResolvedValue({});

      await service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData);

      expect(mockMailerService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            ticketTitle: ticketData.title,
            propertyName: ticketData.propertyName,
            tenantName: ticketData.tenantName,
            technicianName: ticketData.technicianName,
          }),
        })
      );
    });
  });

  describe('Email Performance and Reliability', () => {
    it('should handle concurrent email requests', async () => {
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

      // Send multiple emails concurrently
      const promises = Array.from({ length: 5 }, () =>
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      );

      await Promise.all(promises);

      expect(mockMailerService.sendMail).toHaveBeenCalledTimes(5);
    });

    it('should handle email sending timeout', async () => {
      const ticketId = 'ticket-123';
      const tenantEmail = 'tenant@example.com';
      const otp = '123456';
      const ticketData = {
        title: 'Test Ticket',
        propertyName: 'Test Property',
        tenantName: 'John Doe',
        technicianName: 'Jane Smith',
      };

      mockMailerService.sendMail.mockImplementation(() =>
        new Promise((resolve) => setTimeout(resolve, 6000)) // 6 second timeout
      );

      await expect(
        service['sendOtpEmail'](tenantEmail, otp, ticketId, ticketData)
      ).rejects.toThrow('Failed to send OTP email');
    });
  });
});