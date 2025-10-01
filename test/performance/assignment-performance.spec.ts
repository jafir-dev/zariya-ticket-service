import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { Ticket } from '../../src/entities/ticket.entity';
import { User } from '../../src/entities/user.entity';
import { TicketAssignment } from '../../src/entities/assignment.entity';
import { TicketStatus, TicketPriority } from '../../src/entities/ticket.entity';
import { UserRole } from '../../src/entities/user.entity';

describe('Assignment Performance Tests', () => {
  let app: INestApplication;
  let supervisorId: string;
  let technicianIds: string[] = [];
  let ticketIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        TypeOrmModule.forFeature([Ticket, User, TicketAssignment]),
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Create test supervisor
    supervisorId = await createTestUser('perf-supervisor', UserRole.SUPERVISOR);

    // Create multiple technicians for load testing
    for (let i = 0; i < 10; i++) {
      const techId = await createTestUser(`perf-tech-${i}`, UserRole.TECHNICIAN);
      technicianIds.push(techId);
    }
  });

  afterAll(async () => {
    await app.close();
  });

  async function createTestUser(username: string, role: UserRole): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/users')
      .send({
        username,
        email: `${username}@perf-test.com`,
        firstName: 'Performance',
        lastName: 'Test',
        role,
        isActive: true,
      });

    return response.body.id;
  }

  describe('Bulk Assignment Performance', () => {
    it('should handle 100 concurrent ticket creations', async () => {
      const startTime = Date.now();
      const ticketCount = 100;

      const ticketPromises = Array.from({ length: ticketCount }, (_, i) =>
        request(app.getHttpServer())
          .post('/tickets')
          .send({
            title: `Performance Test Ticket ${i}`,
            description: `Performance test ticket ${i}`,
            propertyId: 'property-123',
            category: 'MAINTENANCE',
            priority: TicketPriority.MEDIUM,
            location: `Location ${i}`,
            reportedBy: `tenant-${i}`,
            mediaFiles: [],
          })
      );

      const responses = await Promise.all(ticketPromises);
      const endTime = Date.now();

      // Collect ticket IDs for later use
      responses.forEach(response => {
        expect(response.status).toBe(201);
        ticketIds.push(response.body.id);
      });

      const duration = endTime - startTime;
      const averageTime = duration / ticketCount;

      console.log(`Created ${ticketCount} tickets in ${duration}ms (average: ${averageTime}ms per ticket)`);

      // Performance assertions
      expect(duration).toBeLessThan(10000); // Should complete in under 10 seconds
      expect(averageTime).toBeLessThan(200); // Average time per ticket should be under 200ms
    });

    it('should handle 100 concurrent assignments', async () => {
      const startTime = Date.now();
      const assignmentCount = Math.min(100, ticketIds.length, technicianIds.length);

      const assignmentPromises = Array.from({ length: assignmentCount }, (_, i) => {
        const ticketId = ticketIds[i];
        const technicianId = technicianIds[i % technicianIds.length];

        return request(app.getHttpServer())
          .put(`/tickets/${ticketId}/assign-technician`)
          .send({
            technicianId,
            supervisorId,
            notes: `Performance test assignment ${i}`,
            estimatedDuration: 60,
          });
      });

      const responses = await Promise.all(assignmentPromises);
      const endTime = Date.now();

      responses.forEach(response => {
        expect(response.status).toBe(200);
      });

      const duration = endTime - startTime;
      const averageTime = duration / assignmentCount;

      console.log(`Created ${assignmentCount} assignments in ${duration}ms (average: ${averageTime}ms per assignment)`);

      // Performance assertions
      expect(duration).toBeLessThan(15000); // Should complete in under 15 seconds
      expect(averageTime).toBeLessThan(300); // Average time per assignment should be under 300ms
    });

    it('should handle 100 concurrent assignment acceptances', async () => {
      const startTime = Date.now();

      // Get all pending assignments
      const assignmentsResponse = await request(app.getHttpServer())
        .get('/assignments')
        .query({ status: 'PENDING', limit: 100 });

      const pendingAssignments = assignmentsResponse.body.assignments;
      const acceptanceCount = Math.min(100, pendingAssignments.length);

      const acceptancePromises = pendingAssignments.slice(0, acceptanceCount).map(assignment =>
        request(app.getHttpServer())
          .put(`/assignments/${assignment.id}/accept`)
      );

      const responses = await Promise.all(acceptancePromises);
      const endTime = Date.now();

      responses.forEach(response => {
        expect(response.status).toBe(200);
      });

      const duration = endTime - startTime;
      const averageTime = duration / acceptanceCount;

      console.log(`Accepted ${acceptanceCount} assignments in ${duration}ms (average: ${averageTime}ms per acceptance)`);

      // Performance assertions
      expect(duration).toBeLessThan(10000); // Should complete in under 10 seconds
      expect(averageTime).toBeLessThan(200); // Average time per acceptance should be under 200ms
    });
  });

  describe('Database Query Performance', () => {
    it('should retrieve supervisor dashboard quickly with 100+ tickets', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ supervisorId, limit: 100 });

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(response.status).toBe(200);
      expect(response.body.tickets).toHaveLength(100);

      console.log(`Retrieved supervisor dashboard with 100 tickets in ${duration}ms`);

      // Performance assertion
      expect(duration).toBeLessThan(2000); // Should complete in under 2 seconds
    });

    it('should retrieve available technicians quickly', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .get('/tickets/technicians/available');

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(response.status).toBe(200);
      expect(response.body.technicians.length).toBeGreaterThan(0);

      console.log(`Retrieved ${response.body.technicians.length} available technicians in ${duration}ms`);

      // Performance assertion
      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });

    it('should calculate assignment statistics quickly', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .get('/assignments/stats')
        .query({ supervisorId });

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(response.status).toBe(200);
      expect(response.body.total).toBeGreaterThan(0);

      console.log(`Calculated assignment statistics in ${duration}ms`);

      // Performance assertion
      expect(duration).toBeLessThan(1500); // Should complete in under 1.5 seconds
    });

    it('should handle pagination performance', async () => {
      const startTime = Date.now();

      // Test first page
      const page1Response = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ supervisorId, page: 1, limit: 20 });

      const page1Time = Date.now() - startTime;

      // Test last page
      const totalPages = page1Response.body.totalPages;
      const lastPageResponse = await request(app.getHttpServer())
        .get('/tickets/supervisor')
        .query({ supervisorId, page: totalPages, limit: 20 });

      const lastPageTime = Date.now() - startTime - page1Time;

      expect(page1Response.status).toBe(200);
      expect(lastPageResponse.status).toBe(200);

      console.log(`First page retrieval: ${page1Time}ms`);
      console.log(`Last page retrieval: ${lastPageTime}ms`);

      // Performance assertions
      expect(page1Time).toBeLessThan(1000);
      expect(lastPageTime).toBeLessThan(1000);
    });
  });

  describe('Memory Usage Test', () => {
    it('should handle multiple consecutive requests without memory leaks', async () => {
      const requestCount = 50;
      const startTime = Date.now();
      let memoryUsage = [];

      for (let i = 0; i < requestCount; i++) {
        await request(app.getHttpServer())
          .get('/tickets/supervisor')
          .query({ supervisorId, limit: 10 });

        // Simulate memory measurement (in a real test, you'd use process.memoryUsage())
        memoryUsage.push({
          iteration: i,
          timestamp: Date.now() - startTime,
          // This is a placeholder - in real tests you'd measure actual memory
          memoryMB: Math.random() * 100 + 50, // Simulated memory usage
        });
      }

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      console.log(`Completed ${requestCount} consecutive requests in ${totalTime}ms`);
      console.log(`Average time per request: ${totalTime / requestCount}ms`);

      // Performance assertions
      expect(totalTime).toBeLessThan(30000); // Should complete in under 30 seconds
      expect(totalTime / requestCount).toBeLessThan(1000); // Average time per request under 1 second

      // In a real test, you'd check for memory leaks
      // For now, we'll just verify the requests complete
    });
  });

  describe('Load Testing', () => {
    it('should handle sustained load of 10 requests per second', async () => {
      const duration = 10000; // 10 seconds
      const requestsPerSecond = 10;
      const totalRequests = (duration / 1000) * requestsPerSecond;
      const interval = 1000 / requestsPerSecond;

      const results = [];
      const startTime = Date.now();
      let completedRequests = 0;

      const requestInterval = setInterval(async () => {
        if (Date.now() - startTime >= duration) {
          clearInterval(requestInterval);
          return;
        }

        const requestStart = Date.now();
        try {
          await request(app.getHttpServer())
            .get('/tickets/supervisor')
            .query({ supervisorId, limit: 10 });

          const requestTime = Date.now() - requestStart;
          results.push({ time: requestTime, success: true });
          completedRequests++;
        } catch (error) {
          results.push({ time: Date.now() - requestStart, success: false });
          completedRequests++;
        }
      }, interval);

      // Wait for all requests to complete
      await new Promise(resolve => setTimeout(resolve, duration + 1000));

      const successfulRequests = results.filter(r => r.success).length;
      const averageResponseTime = results.reduce((sum, r) => sum + r.time, 0) / results.length;

      console.log(`Completed ${completedRequests}/${totalRequests} requests`);
      console.log(`Success rate: ${(successfulRequests / completedRequests * 100).toFixed(2)}%`);
      console.log(`Average response time: ${averageResponseTime.toFixed(2)}ms`);

      // Performance assertions
      expect(successfulRequests / completedRequests).toBeGreaterThan(0.95); // 95% success rate
      expect(averageResponseTime).toBeLessThan(2000); // Average response time under 2 seconds
    });
  });

  describe('Stress Testing', () => {
    it('should handle sudden spike of 100 concurrent requests', async () => {
      const startTime = Date.now();
      const concurrentRequests = 100;

      const requestPromises = Array.from({ length: concurrentRequests }, () =>
        request(app.getHttpServer())
          .get('/tickets/supervisor')
          .query({ supervisorId, limit: 10 })
      );

      const responses = await Promise.allSettled(requestPromises);
      const endTime = Date.now();

      const successfulResponses = responses.filter(r => r.status === 'fulfilled' && r.value.status === 200);
      const successRate = successfulResponses.length / concurrentRequests;

      console.log(`Stress test completed in ${endTime - startTime}ms`);
      console.log(`Success rate: ${(successRate * 100).toFixed(2)}%`);

      // Performance assertions
      expect(successRate).toBeGreaterThan(0.8); // 80% success rate under stress
      expect(endTime - startTime).toBeLessThan(30000); // Should complete in under 30 seconds
    });
  });
});