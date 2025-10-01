import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketModule } from '../src/ticket.module';
import { Ticket } from '../src/entities/ticket.entity';
import { MediaFile } from '../src/entities/media-file.entity';
import { User } from '../src/entities/user.entity';
import { Repository } from 'typeorm';
import * as request from 'supertest';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TicketStatus, TicketPriority } from '../src/dto/create-ticket.dto';

describe('Ticket Creation Integration Tests', () => {
  let app: INestApplication;
  let ticketRepository: Repository<Ticket>;
  let userRepository: Repository<User>;
  let jwtToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
        }),
        TypeOrmModule.forRoot({
          type: 'mysql',
          host: 'localhost',
          port: 3306,
          username: 'test_user',
          password: 'test_password',
          database: 'zariya_test',
          entities: [Ticket, MediaFile, User],
          synchronize: true,
        }),
        TypeOrmModule.forFeature([Ticket, MediaFile, User]),
        JwtModule.registerAsync({
          imports: [ConfigModule],
          useFactory: async (configService: ConfigService) => ({
            secret: configService.get<string>('JWT_SECRET'),
            signOptions: { expiresIn: '1h' },
          }),
          inject: [ConfigService],
        }),
        TicketModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    ticketRepository = moduleFixture.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));

    // Create test user and get JWT token
    const testUser = userRepository.create({
      id: 'test-user-1',
      email: 'tenant@test.com',
      fullName: 'Test Tenant',
      role: 'TENANT',
      passwordHash: 'hashed_password',
    });
    await userRepository.save(testUser);

    // Generate JWT token for authentication
    const configService = moduleFixture.get<ConfigService>(ConfigService);
    const jwtService = moduleFixture.get(JwtService);
    jwtToken = jwtService.sign({
      sub: testUser.id,
      email: testUser.email,
      role: testUser.role,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await ticketRepository.delete({});
  });

  describe('POST /tickets - Create Ticket', () => {
    it('should create a new ticket with valid data', async () => {
      const createTicketDto = {
        title: 'Leaking Kitchen Faucet',
        description: 'The kitchen sink faucet has been leaking for the past 2 days. Water is dripping continuously.',
        priority: TicketPriority.MEDIUM,
        category: 'Plumbing',
        location: {
          propertyId: 'property-1',
          propertyName: 'Sunset Apartments',
          unitNumber: 'A-101',
          floor: '1',
          area: 'Kitchen',
        },
      };

      const response = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(createTicketDto)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Ticket created successfully');
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.title).toBe(createTicketDto.title);
      expect(response.body.data.description).toBe(createTicketDto.description);
      expect(response.body.data.status).toBe(TicketStatus.NEW);
      expect(response.body.data.priority).toBe(createTicketDto.priority);
      expect(response.body.data.category).toBe(createTicketDto.category);
      expect(response.body.data.creatorId).toBe('test-user-1');
      expect(response.body.data).toHaveProperty('createdAt');
      expect(response.body.data).toHaveProperty('updatedAt');

      // Verify ticket was saved to database
      const savedTicket = await ticketRepository.findOne({
        where: { id: response.body.data.id },
      });
      expect(savedTicket).toBeDefined();
      expect(savedTicket.title).toBe(createTicketDto.title);
      expect(savedTicket.status).toBe(TicketStatus.NEW);
    });

    it('should create ticket with default priority when not provided', async () => {
      const createTicketDto = {
        title: 'Broken Light Bulb',
        description: 'The light bulb in the living room is not working.',
        location: {
          propertyId: 'property-1',
          propertyName: 'Sunset Apartments',
          unitNumber: 'A-101',
          floor: '1',
          area: 'Living Room',
        },
      };

      const response = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(createTicketDto)
        .expect(201);

      expect(response.body.data.priority).toBe(TicketPriority.MEDIUM);
    });

    it('should validate required fields', async () => {
      const invalidDto = {
        description: 'Missing title and location',
      };

      await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(invalidDto)
        .expect(400);
    });

    it('should validate title length', async () => {
      const invalidDto = {
        title: 'A'.repeat(256), // Exceeds 255 characters
        description: 'Valid description',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(invalidDto)
        .expect(400);
    });

    it('should validate priority enum values', async () => {
      const invalidDto = {
        title: 'Test Ticket',
        description: 'Test description',
        priority: 'INVALID_PRIORITY',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(invalidDto)
        .expect(400);
    });

    it('should require authentication', async () => {
      const createTicketDto = {
        title: 'Test Ticket',
        description: 'Test description',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      await request(app.getHttpServer())
        .post('/tickets')
        .send(createTicketDto)
        .expect(401);
    });

    it('should handle invalid JWT token', async () => {
      const createTicketDto = {
        title: 'Test Ticket',
        description: 'Test description',
        location: {
          propertyId: 'property-1',
          propertyName: 'Test Property',
        },
      };

      await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', 'Bearer invalid_token')
        .send(createTicketDto)
        .expect(401);
    });
  });

  describe('GET /tickets - Get Tickets', () => {
    beforeEach(async () => {
      // Create test tickets
      const tickets = [
        {
          id: 'ticket-1',
          title: 'Leaking Faucet',
          description: 'Kitchen faucet leaking',
          status: TicketStatus.NEW,
          priority: TicketPriority.HIGH,
          category: 'Plumbing',
          creatorId: 'test-user-1',
          supervisorId: 'supervisor-1',
          propertyId: 'property-1',
          propertyName: 'Sunset Apartments',
          unitNumber: 'A-101',
        },
        {
          id: 'ticket-2',
          title: 'Broken Window',
          description: 'Bedroom window broken',
          status: TicketStatus.IN_PROGRESS,
          priority: TicketPriority.MEDIUM,
          category: 'General',
          creatorId: 'test-user-1',
          supervisorId: 'supervisor-1',
          propertyId: 'property-1',
          propertyName: 'Sunset Apartments',
          unitNumber: 'A-101',
        },
        {
          id: 'ticket-3',
          title: 'AC Not Working',
          description: 'Air conditioning not working',
          status: TicketStatus.COMPLETED,
          priority: TicketPriority.LOW,
          category: 'HVAC',
          creatorId: 'test-user-1',
          supervisorId: 'supervisor-1',
          propertyId: 'property-1',
          propertyName: 'Sunset Apartments',
          unitNumber: 'A-101',
        },
      ];

      for (const ticketData of tickets) {
        const ticket = ticketRepository.create(ticketData);
        await ticketRepository.save(ticket);
      }
    });

    it('should get all tickets for authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tickets).toHaveLength(3);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.pagination.total).toBe(3);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(10);
    });

    it('should filter tickets by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?status=NEW')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(1);
      expect(response.body.data.tickets[0].status).toBe(TicketStatus.NEW);
    });

    it('should filter tickets by priority', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?priority=HIGH')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(1);
      expect(response.body.data.tickets[0].priority).toBe(TicketPriority.HIGH);
    });

    it('should filter tickets by category', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?category=Plumbing')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(1);
      expect(response.body.data.tickets[0].category).toBe('Plumbing');
    });

    it('should handle pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?page=1&limit=2')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(2);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(2);
      expect(response.body.data.pagination.total).toBe(3);
      expect(response.body.data.pagination.pages).toBe(2);
    });

    it('should handle sorting', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?sortBy=createdAt&sortOrder=ASC')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(3);
      // Verify sorting order (oldest first)
      expect(response.body.data.tickets[0].id).toBe('ticket-1');
    });

    it('should handle multiple filters', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?status=NEW&priority=HIGH&category=Plumbing')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(1);
      expect(response.body.data.tickets[0].status).toBe(TicketStatus.NEW);
      expect(response.body.data.tickets[0].priority).toBe(TicketPriority.HIGH);
      expect(response.body.data.tickets[0].category).toBe('Plumbing');
    });

    it('should return empty result for non-matching filters', async () => {
      const response = await request(app.getHttpServer())
        .get('/tickets?status=CANCELLED')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.data.tickets).toHaveLength(0);
      expect(response.body.data.pagination.total).toBe(0);
    });
  });

  describe('GET /tickets/:id - Get Ticket by ID', () => {
    let testTicket: Ticket;

    beforeEach(async () => {
      testTicket = ticketRepository.create({
        id: 'test-ticket-1',
        title: 'Test Ticket',
        description: 'Test ticket for get by ID',
        status: TicketStatus.NEW,
        priority: TicketPriority.MEDIUM,
        category: 'General',
        creatorId: 'test-user-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Property',
        unitNumber: '101',
      });
      await ticketRepository.save(testTicket);
    });

    it('should get ticket by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/tickets/${testTicket.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testTicket.id);
      expect(response.body.data.title).toBe(testTicket.title);
      expect(response.body.data.creator.id).toBe('test-user-1');
    });

    it('should return 404 for non-existent ticket', async () => {
      await request(app.getHttpServer())
        .get('/tickets/non-existent-id')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(404);
    });

    it('should return 404 for ticket belonging to different user', async () => {
      // Create ticket for different user
      const otherUserTicket = ticketRepository.create({
        id: 'other-user-ticket',
        title: 'Other User Ticket',
        description: 'Ticket for other user',
        status: TicketStatus.NEW,
        priority: TicketPriority.MEDIUM,
        category: 'General',
        creatorId: 'other-user-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Property',
        unitNumber: '101',
      });
      await ticketRepository.save(otherUserTicket);

      await request(app.getHttpServer())
        .get(`/tickets/${otherUserTicket.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(404);
    });
  });

  describe('PUT /tickets/:id - Update Ticket', () => {
    let testTicket: Ticket;

    beforeEach(async () => {
      testTicket = ticketRepository.create({
        id: 'test-ticket-1',
        title: 'Original Title',
        description: 'Original description',
        status: TicketStatus.NEW,
        priority: TicketPriority.MEDIUM,
        category: 'General',
        creatorId: 'test-user-1',
        supervisorId: 'supervisor-1',
        propertyId: 'property-1',
        propertyName: 'Test Property',
        unitNumber: '101',
      });
      await ticketRepository.save(testTicket);
    });

    it('should update ticket title', async () => {
      const updateDto = {
        title: 'Updated Title',
      };

      const response = await request(app.getHttpServer())
        .put(`/tickets/${testTicket.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.data.title).toBe('Updated Title');
      expect(response.body.data.description).toBe('Original description'); // Unchanged
    });

    it('should update ticket status', async () => {
      const updateDto = {
        status: TicketStatus.IN_PROGRESS,
      };

      const response = await request(app.getHttpServer())
        .put(`/tickets/${testTicket.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.data.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('should update multiple fields', async () => {
      const updateDto = {
        title: 'Updated Title',
        description: 'Updated description',
        priority: TicketPriority.HIGH,
        status: TicketStatus.IN_PROGRESS,
      };

      const response = await request(app.getHttpServer())
        .put(`/tickets/${testTicket.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.data.title).toBe('Updated Title');
      expect(response.body.data.description).toBe('Updated description');
      expect(response.body.data.priority).toBe(TicketPriority.HIGH);
      expect(response.body.data.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('should return 404 for non-existent ticket', async () => {
      const updateDto = {
        title: 'Updated Title',
      };

      await request(app.getHttpServer())
        .put('/tickets/non-existent-id')
        .set('Authorization', `Bearer ${jwtToken}`)
        .send(updateDto)
        .expect(404);
    });
  });
});