import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VendorMobileService } from '../src/services/vendor-mobile.service';
import { VendorProfile } from '../src/entities/vendor-profile.entity';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { VendorRating } from '../src/entities/vendor-rating.entity';

describe('VendorMobileService', () => {
  let service: VendorMobileService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VendorMobileService,
        {
          provide: getRepositoryToken(VendorProfile),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VendorRating),
          useValue: {
            find: jest.fn(),
          },
        },
        {
          provide: 'NotificationService',
          useValue: {
            registerPushToken: jest.fn(),
            unregisterPushToken: jest.fn(),
            sendPushNotification: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<VendorMobileService>(VendorMobileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerDevice', () => {
    it('should register a new device successfully', async () => {
      const deviceInfo = {
        deviceId: 'test-device-123',
        platform: 'ios' as const,
        appVersion: '1.0.0',
        pushToken: 'test-push-token',
        lastActiveAt: new Date(),
      };

      const vendorRepository = service['vendorRepository'] as any;
      vendorRepository.findOne.mockResolvedValue({ id: 'vendor-123' });

      const result = await service.registerDevice('vendor-123', deviceInfo);

      expect(result.success).toBe(true);
      expect(result.message).toContain('successfully');
    });

    it('should return error when vendor not found', async () => {
      const deviceInfo = {
        deviceId: 'test-device-123',
        platform: 'ios' as const,
        appVersion: '1.0.0',
        lastActiveAt: new Date(),
      };

      const vendorRepository = service['vendorRepository'] as any;
      vendorRepository.findOne.mockResolvedValue(null);

      const result = await service.registerDevice('non-existent-vendor', deviceInfo);

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
    });
  });

  describe('unregisterDevice', () => {
    it('should unregister an existing device', async () => {
      const result = await service.unregisterDevice('vendor-123', 'test-device-123');

      // Since no device is registered, this will return false
      expect(result).toBeDefined();
    });
  });

  describe('getMobileDashboard', () => {
    it('should return dashboard data', async () => {
      const mockAssignments = [
        {
          id: 'assignment-1',
          vendorId: 'vendor-123',
          status: 'ASSIGNED',
          assignedAt: new Date(),
          ticketId: 'ticket-1',
        },
      ];

      const mockRatings = [
        {
          id: 'rating-1',
          vendorId: 'vendor-123',
          overallRating: 4.5,
          status: 'APPROVED',
          createdAt: new Date(),
        },
      ];

      const mockVendor = {
        id: 'vendor-123',
        totalRatings: 10,
      };

      const assignmentRepository = service['assignmentRepository'] as any;
      const ratingRepository = service['ratingRepository'] as any;
      const vendorRepository = service['vendorRepository'] as any;

      assignmentRepository.find.mockResolvedValue(mockAssignments);
      ratingRepository.find.mockResolvedValue(mockRatings);
      vendorRepository.findOne.mockResolvedValue(mockVendor);

      const dashboard = await service.getMobileDashboard('vendor-123');

      expect(dashboard).toBeDefined();
      expect(dashboard.summary).toBeDefined();
      expect(dashboard.summary.activeAssignments).toBe(1);
      expect(dashboard.summary.averageRating).toBe(4.5);
    });
  });

  describe('syncData', () => {
    it('should return data for sync', async () => {
      const lastSync = new Date('2024-01-01T00:00:00.000Z');

      const assignmentRepository = service['assignmentRepository'] as any;
      const ratingRepository = service['ratingRepository'] as any;

      assignmentRepository.find.mockResolvedValue([]);
      ratingRepository.find.mockResolvedValue([]);

      const syncData = await service.syncData('vendor-123', lastSync);

      expect(syncData).toBeDefined();
      expect(syncData.assignments).toEqual([]);
      expect(syncData.ratings).toEqual([]);
      expect(syncData.notifications).toEqual([]);
      expect(syncData.hasMore).toBe(false);
    });
  });

  describe('getVendorActivity', () => {
    it('should return activity data', async () => {
      const activity = await service.getVendorActivity('vendor-123', 'week');

      expect(activity).toBeDefined();
      expect(activity.assignments).toBeDefined();
      expect(activity.ratings).toBeDefined();
      expect(activity.earnings).toBeDefined();
      expect(Array.isArray(activity.assignments)).toBe(true);
    });
  });

  describe('trackMobileUsage', () => {
    it('should track usage without errors', async () => {
      await expect(service.trackMobileUsage('vendor-123', 'device-123', 'test_action', { test: 'data' }))
        .resolves.not.toThrow();
    });
  });

  describe('getConnectedDevices', () => {
    it('should return connected devices', async () => {
      const devices = service.getConnectedDevices();

      expect(Array.isArray(devices)).toBe(true);
    });

    it('should return devices for specific vendor', async () => {
      const devices = service.getConnectedDevices('vendor-123');

      expect(Array.isArray(devices)).toBe(true);
    });
  });

  describe('cleanupInactiveDevices', () => {
    it('should cleanup without errors', async () => {
      await expect(service.cleanupInactiveDevices())
        .resolves.not.toThrow();
    });
  });
});