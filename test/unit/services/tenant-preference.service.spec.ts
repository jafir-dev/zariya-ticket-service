import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantPreferenceService } from '../../../src/services/tenant-preference.service';
import { TenantPreference, NotificationType, NotificationCategory } from '../../../src/entities/tenant-preference.entity';

describe('TenantPreferenceService', () => {
  let service: TenantPreferenceService;
  let repository: Repository<TenantPreference>;

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockTenantPreference: TenantPreference = {
    id: 'pref-id',
    tenantId: 'tenant-id',
    notificationCategory: NotificationCategory.INVOICE_GENERATED,
    enabledChannels: [NotificationType.EMAIL],
    isEnabled: true,
    emailFrequency: 'immediate' as any,
    languagePreference: 'en',
    timezone: 'UTC',
    createdAt: new Date(),
    updatedAt: new Date(),
    updatedBy: 'tenant',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantPreferenceService,
        {
          provide: getRepositoryToken(TenantPreference),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<TenantPreferenceService>(TenantPreferenceService);
    repository = module.get<Repository<TenantPreference>>(getRepositoryToken(TenantPreference));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getTenantPreferences', () => {
    it('should return tenant preferences', async () => {
      const tenantId = 'tenant-id';
      const preferences = [mockTenantPreference];
      mockRepository.find.mockResolvedValue(preferences);

      const result = await service.getTenantPreferences(tenantId);

      expect(result).toEqual(preferences);
      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { tenantId, isEnabled: true },
      });
    });
  });

  describe('getPreferenceForCategory', () => {
    it('should return preference for specific category', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      mockRepository.findOne.mockResolvedValue(mockTenantPreference);

      const result = await service.getPreferenceForCategory(tenantId, category);

      expect(result).toEqual(mockTenantPreference);
      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: {
          tenantId,
          notificationCategory: category,
          isEnabled: true,
        },
      });
    });

    it('should return null when preference not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getPreferenceForCategory('tenant-id', NotificationCategory.INVOICE_GENERATED);

      expect(result).toBeNull();
    });
  });

  describe('createDefaultPreferences', () => {
    it('should create default preferences for tenant', async () => {
      const tenantId = 'tenant-id';
      const savedPreferences = [mockTenantPreference];

      mockRepository.create.mockReturnValue(mockTenantPreference);
      mockRepository.save.mockResolvedValue(mockTenantPreference);

      const result = await service.createDefaultPreferences(tenantId);

      expect(result).toEqual(savedPreferences);
      expect(mockRepository.create).toHaveBeenCalledTimes(3); // 3 invoice-related categories
      expect(mockRepository.save).toHaveBeenCalledTimes(3);
    });
  });

  describe('updatePreference', () => {
    it('should update existing preference', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const updates = {
        enabledChannels: [NotificationType.EMAIL, NotificationType.SMS],
        emailFrequency: 'daily' as any,
      };

      mockRepository.findOne.mockResolvedValue(mockTenantPreference);
      mockRepository.save.mockResolvedValue({ ...mockTenantPreference, ...updates });

      const result = await service.updatePreference(tenantId, category, updates);

      expect(result).toEqual({ ...mockTenantPreference, ...updates });
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          ...mockTenantPreference,
          ...updates,
          updatedBy: 'tenant',
        })
      );
    });

    it('should create new preference if not exists', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const updates = {
        enabledChannels: [NotificationType.EMAIL],
        isEnabled: true,
      };

      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockTenantPreference);
      mockRepository.save.mockResolvedValue(mockTenantPreference);

      const result = await service.updatePreference(tenantId, category, updates);

      expect(result).toEqual(mockTenantPreference);
      expect(mockRepository.create).toHaveBeenCalledWith({
        tenantId,
        notificationCategory: category,
        ...updates,
        updatedBy: 'tenant',
      });
    });
  });

  describe('shouldSendNotification', () => {
    it('should return true when preference allows notification', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const channel = NotificationType.EMAIL;

      mockRepository.findOne.mockResolvedValue(mockTenantPreference);

      const result = await service.shouldSendNotification(tenantId, category, channel);

      expect(result).toBe(true);
    });

    it('should return false when preference disables notification', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const channel = NotificationType.EMAIL;

      mockRepository.findOne.mockResolvedValue({
        ...mockTenantPreference,
        isEnabled: false,
      });

      const result = await service.shouldSendNotification(tenantId, category, channel);

      expect(result).toBe(false);
    });

    it('should return false when channel not in enabled channels', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const channel = NotificationType.SMS;

      mockRepository.findOne.mockResolvedValue(mockTenantPreference);

      const result = await service.shouldSendNotification(tenantId, category, channel);

      expect(result).toBe(false);
    });

    it('should return default (true) when preference not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.shouldSendNotification('tenant-id', NotificationCategory.INVOICE_GENERATED, NotificationType.EMAIL);

      expect(result).toBe(true);
    });
  });

  describe('getEnabledChannels', () => {
    it('should return enabled channels from preference', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;
      const expectedChannels = [NotificationType.EMAIL];

      mockRepository.findOne.mockResolvedValue(mockTenantPreference);

      const result = await service.getEnabledChannels(tenantId, category);

      expect(result).toEqual(expectedChannels);
    });

    it('should return default channels when preference not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getEnabledChannels('tenant-id', NotificationCategory.INVOICE_GENERATED);

      expect(result).toEqual([NotificationType.EMAIL]);
    });
  });

  describe('disableNotificationCategory', () => {
    it('should disable notification category', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;

      mockRepository.update.mockResolvedValue({ affected: 1 });

      await service.disableNotificationCategory(tenantId, category);

      expect(mockRepository.update).toHaveBeenCalledWith(
        { tenantId, notificationCategory: category },
        { isEnabled: false, updatedBy: 'tenant' }
      );
    });
  });

  describe('enableNotificationCategory', () => {
    it('should enable existing notification category', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;

      mockRepository.findOne.mockResolvedValue(mockTenantPreference);
      mockRepository.update.mockResolvedValue({ affected: 1 });

      await service.enableNotificationCategory(tenantId, category);

      expect(mockRepository.update).toHaveBeenCalledWith(
        { id: mockTenantPreference.id },
        { isEnabled: true, updatedBy: 'tenant' }
      );
    });

    it('should create default preferences when none exist', async () => {
      const tenantId = 'tenant-id';
      const category = NotificationCategory.INVOICE_GENERATED;

      mockRepository.findOne.mockResolvedValue(null);
      const createDefaultSpy = jest.spyOn(service, 'createDefaultPreferences').mockResolvedValue([]);

      await service.enableNotificationCategory(tenantId, category);

      expect(createDefaultSpy).toHaveBeenCalledWith(tenantId);
    });
  });

  describe('batchUpdatePreferences', () => {
    it('should update multiple preferences', async () => {
      const tenantId = 'tenant-id';
      const categoryPreferences = [
        {
          category: NotificationCategory.INVOICE_GENERATED,
          enabledChannels: [NotificationType.EMAIL],
          isEnabled: true,
        },
        {
          category: NotificationCategory.INVOICE_OVERDUE,
          enabledChannels: [NotificationType.EMAIL, NotificationType.SMS],
          isEnabled: true,
          emailFrequency: 'daily' as any,
        },
      ];

      const updateSpy = jest.spyOn(service, 'updatePreference').mockResolvedValue(mockTenantPreference);

      const result = await service.batchUpdatePreferences(tenantId, categoryPreferences);

      expect(result).toHaveLength(2);
      expect(updateSpy).toHaveBeenCalledTimes(2);
    });
  });
});