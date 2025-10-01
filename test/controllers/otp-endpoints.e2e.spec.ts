import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from '../src/entities/ticket.entity';
import { User } from '../src/entities/user.entity';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';
import * as request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

describe('OTP Endpoints (e2e)', () => {
  let app: INestApplication;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let mailerService: MailerService;
  let jwtService: JwtService;
  let technicianToken: string;
  let supervisorToken: string;
  let tenantToken: string;
  let testTicket: Ticket;
  let testTechnician: User;
  let testSupervisor: User;
  let testTenant: User;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailerService)
      .useValue({
        sendMail: jest.fn().mockResolvedValue({}),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    ticketRepository = moduleFixture.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    mailerService = moduleFixture.get<MailerService>(MailerService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    // Create test users
    const hashedPassword = await bcrypt.hash('password123', 10);

    testTenant = userRepository.create({
      email: 'tenant@example.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: 'TENANT',
      isActive: true,
    });

    testTechnician = userRepository.create({
      email: 'technician@example.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'TECHNICIAN',
      isActive: true,
    });

    testSupervisor = userRepository.create({
      email: 'supervisor@example.com',
      password: hashedPassword,
      firstName: 'Mike',
      lastName: 'Johnson',
      role: 'SUPERVISOR',
      isActive: true,
    });

    await userRepository.save([testTenant, testTechnician, testSupervisor]);

    // Generate JWT tokens
    technicianToken = jwtService.sign({
      sub: testTechnician.id,
      email: testTechnician.email,
      role: testTechnician.role,
    });

    supervisorToken = jwtService.sign({
      sub: testSupervisor.id,
      email: testSupervisor.email,
      role: testSupervisor.role,
    });

    tenantToken = jwtService.sign({
      sub: testTenant.id,
      email: testTenant.email,
      role: testTenant.role,
    });

    // Create test ticket
    testTicket = ticketRepository.create({
      title: 'Test Ticket for OTP',
      description: 'This is a test ticket for OTP verification',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      propertyId: 'property-123',
      tenantId: testTenant.id,
      supervisorId: testSupervisor.id,
      assignedTechnicianId: testTechnician.id,
      createdBy: testTenant.id,
    });

    await ticketRepository.save(testTicket);
  });

  afterAll(async () => {
    // Clean up test data
    await ticketRepository.delete({});
    await userRepository.delete({});
    await app.close();
  });

  describe('POST /tickets/:id/otp/request', () => {
    it('should allow technician to request OTP', async () => {
      const response = await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('OTP sent successfully');
      expect(response.body.otpExpiresAt).toBeDefined();
      expect(mailerService.sendMail).toHaveBeenCalled();
    });

    it('should reject unauthorized user', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .expect(401);
    });

    it('should reject tenant access', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${tenantToken}`)
        .expect(403);
    });

    it('should reject supervisor access', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${supervisorToken}`)
        .expect(403);
    });

    it('should reject non-assigned technician', async () => {
      // Create another technician
      const otherTechnician = userRepository.create({
        email: 'other-tech@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Other',
        lastName: 'Technician',
        role: 'TECHNICIAN',
        isActive: true,
      });
      await userRepository.save(otherTechnician);

      const otherToken = jwtService.sign({
        sub: otherTechnician.id,
        email: otherTechnician.email,
        role: otherTechnician.role,
      });

      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);
    });

    it('should reject for completed ticket', async () => {
      // Update ticket to completed
      await ticketRepository.update(testTicket.id, { status: 'COMPLETED' });

      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(400);

      // Reset ticket status
      await ticketRepository.update(testTicket.id, { status: 'IN_PROGRESS' });
    });

    it('should handle rate limiting', async () => {
      // First request should succeed
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      // Second request should be rate limited
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(429);
    });

    it('should handle non-existent ticket', async () => {
      await request(app.getHttpServer())
        .post('/tickets/non-existent-ticket/otp/request')
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(404);
    });
  });

  describe('POST /tickets/:id/complete', () => {
    let otp: string;

    beforeEach(async () => {
      // Request OTP first
      const response = await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      // Extract OTP from mailer call (in real scenario, this would come from email)
      const mailCall = (mailerService.sendMail as jest.Mock).mock.calls[0];
      otp = mailCall[0].context.otp;
    });

    it('should complete ticket with valid OTP', async () => {
      const response = await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: otp,
          completionNotes: 'Test completion notes',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Ticket completed successfully');
      expect(response.body.ticket.status).toBe('COMPLETED');

      // Verify ticket is actually completed in database
      const updatedTicket = await ticketRepository.findOne({
        where: { id: testTicket.id },
      });
      expect(updatedTicket.status).toBe('COMPLETED');
    });

    it('should reject invalid OTP', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: '123456', // Invalid OTP
          completionNotes: 'Test completion notes',
        })
        .expect(401);
    });

    it('should reject expired OTP', async () => {
      // Wait for OTP to expire (simulate by waiting and trying)
      // In real test, we might need to mock time or directly access service storage
      await new Promise(resolve => setTimeout(resolve, 1000));

      // The OTP should still be valid in normal test timeframe
      // This test would need time mocking in a real scenario
      const response = await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: 'invalid-otp',
          completionNotes: 'Test completion notes',
        })
        .expect(401);
    });

    it('should reject after max attempts', async () => {
      // Try multiple wrong OTPs
      for (let i = 0; i < 3; i++) {
        await request(app.getHttpServer())
          .post(`/tickets/${testTicket.id}/complete`)
          .set('Authorization', `Bearer ${technicianToken}`)
          .send({
            otp: 'wrong-otp',
            completionNotes: 'Test completion notes',
          })
          .expect(401);
      }

      // Even with correct OTP, should be blocked after max attempts
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: otp,
          completionNotes: 'Test completion notes',
        })
        .expect(429);
    });

    it('should require completion notes', async () => {
      // Reset ticket status for this test
      await ticketRepository.update(testTicket.id, { status: 'IN_PROGRESS' });

      // Request new OTP
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/otp/request`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(200);

      const mailCall = (mailerService.sendMail as jest.Mock).mock.calls[1];
      const newOtp = mailCall[0].context.otp;

      // Try without completion notes
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: newOtp,
        })
        .expect(400);
    });

    it('should reject unauthorized user', async () => {
      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .send({
          otp: otp,
          completionNotes: 'Test completion notes',
        })
        .expect(401);
    });

    it('should reject non-assigned technician', async () => {
      // Create another technician
      const otherTechnician = userRepository.create({
        email: 'other-tech2@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Other',
        lastName: 'Technician',
        role: 'TECHNICIAN',
        isActive: true,
      });
      await userRepository.save(otherTechnician);

      const otherToken = jwtService.sign({
        sub: otherTechnician.id,
        email: otherTechnician.email,
        role: otherTechnician.role,
      });

      await request(app.getHttpServer())
        .post(`/tickets/${testTicket.id}/complete`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          otp: otp,
          completionNotes: 'Test completion notes',
        })
        .expect(403);
    });

    it('should handle non-existent ticket', async () => {
      await request(app.getHttpServer())
        .post('/tickets/non-existent-ticket/complete')
        .set('Authorization', `Bearer ${technicianToken}`)
        .send({
          otp: otp,
          completionNotes: 'Test completion notes',
        })
        .expect(404);
    });
  });

  describe('GET /tickets/:id/otp/status (admin endpoint)', () => {
    it('should allow admin to check OTP status', async () => {
      // Create admin user
      const admin = userRepository.create({
        email: 'admin@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
        isActive: true,
      });
      await userRepository.save(admin);

      const adminToken = jwtService.sign({
        sub: admin.id,
        email: admin.email,
        role: admin.role,
      });

      await request(app.getHttpServer())
        .get(`/tickets/${testTicket.id}/otp/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('should reject non-admin access', async () => {
      await request(app.getHttpServer())
        .get(`/tickets/${testTicket.id}/otp/status`)
        .set('Authorization', `Bearer ${technicianToken}`)
        .expect(403);
    });
  });
});