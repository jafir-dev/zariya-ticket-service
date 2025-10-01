import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VendorRatingService } from '../src/services/vendor-rating.service';
import { VendorRating, VendorRatingFlag, RatingSource, RatingCategory, RatingStatus } from '../src/entities/vendor-rating.entity';
import { TicketAssignment } from '../src/entities/assignment.entity';
import { VendorProfile } from '../src/entities/vendor-profile.entity';
import { User } from '../src/entities/user.entity';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';

describe('VendorRatingService', () => {
  let service: VendorRatingService;
  let ratingRepository: Repository<VendorRating>;
  let flagRepository: Repository<VendorRatingFlag>;
  let assignmentRepository: Repository<TicketAssignment>;
  let vendorRepository: Repository<VendorProfile>;
  let userRepository: Repository<User>;

  const mockUser = {
    id: 'user-123',
    email: 'tenant@example.com',
    role: 'TENANT',
    firstName: 'John',
    lastName: 'Doe'
  };

  const mockVendor = {
    id: 'vendor-123',
    userId: 'vendor-user-123',
    businessName: 'ABC Plumbing',
    averageRating: 4.2,
    totalRatings: 10
  };

  const mockAssignment = {
    id: 'assignment-123',
    vendorId: 'vendor-123',
    ticketId: 'ticket-123',
    supervisorId: 'supervisor-123',
    status: 'VENDOR_COMPLETED',
    vendor: mockVendor,
    ticket: {
      id: 'ticket-123',
      title: 'Plumbing Repair',
      creatorId: 'user-123'
    }
  };

  const mockRating = {
    id: 'rating-123',
    vendorId: 'vendor-123',
    assignmentId: 'assignment-123',
    raterId: 'user-123',
    source: RatingSource.TENANT,
    overallRating: 4.5,
    categoryRatings: {
      QUALITY: 4.0,
      TIMELINESS: 5.0,
      PROFESSIONALISM: 4.5,
      COMMUNICATION: 4.0,
      VALUE: 4.5
    },
    review: 'Great service, very professional',
    status: RatingStatus.PENDING,
    tags: ['professional', 'punctual'],
    helpfulCount: 0,
    reportCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VendorRatingService,
        {
          provide: getRepositoryToken(VendorRating),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            count: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VendorRatingFlag),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(TicketAssignment),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(VendorProfile),
          useValue: {
            findOne: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<VendorRatingService>(VendorRatingService);
    ratingRepository = module.get<Repository<VendorRating>>(getRepositoryToken(VendorRating));
    flagRepository = module.get<Repository<VendorRatingFlag>>(getRepositoryToken(VendorRatingFlag));
    assignmentRepository = module.get<Repository<TicketAssignment>>(getRepositoryToken(TicketAssignment));
    vendorRepository = module.get<Repository<VendorProfile>>(getRepositoryToken(VendorProfile));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  describe('createRating', () => {
    it('should create a new rating successfully', async () => {
      const request = {
        assignmentId: 'assignment-123',
        overallRating: 4.5,
        categoryRatings: {
          QUALITY: 4.0,
          TIMELINESS: 5.0
        },
        review: 'Great service',
        isAnonymous: false
      };

      assignmentRepository.findOne.mockResolvedValue(mockAssignment);
      ratingRepository.create.mockReturnValue(mockRating);
      ratingRepository.save.mockResolvedValue(mockRating);

      const result = await service.createRating('user-123', request);

      expect(result).toBeDefined();
      expect(result.overallRating).toBe(4.5);
      expect(ratingRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        vendorId: 'vendor-123',
        raterId: 'user-123',
        source: RatingSource.TENANT
      }));
    });

    it('should throw error if assignment not found', async () => {
      const request = {
        assignmentId: 'non-existent',
        overallRating: 4.5,
        review: 'Great service'
      };

      assignmentRepository.findOne.mockResolvedValue(null);

      await expect(service.createRating('user-123', request))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw error if assignment not completed', async () => {
      const request = {
        assignmentId: 'assignment-123',
        overallRating: 4.5,
        review: 'Great service'
      };

      assignmentRepository.findOne.mockResolvedValue({
        ...mockAssignment,
        status: 'IN_PROGRESS'
      });

      await expect(service.createRating('user-123', request))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error for invalid rating data', async () => {
      const request = {
        assignmentId: 'assignment-123',
        overallRating: 6.0, // Invalid: > 5
        review: 'Great service'
      };

      await expect(service.createRating('user-123', request))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getVendorRatings', () => {
    it('should return vendor ratings with pagination', async () => {
      const mockRatings = [mockRating, { ...mockRating, id: 'rating-124' }];
      ratingRepository.find.mockResolvedValue(mockRatings);
      ratingRepository.count.mockResolvedValue(2);

      const result = await service.getVendorRatings('vendor-123', {
        page: 1,
        limit: 10
      });

      expect(result.ratings).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should filter by rating source', async () => {
      ratingRepository.find.mockResolvedValue([mockRating]);
      ratingRepository.count.mockResolvedValue(1);

      const result = await service.getVendorRatings('vendor-123', {
        page: 1,
        limit: 10,
        source: RatingSource.TENANT
      });

      expect(ratingRepository.find).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({
          source: RatingSource.TENANT
        })
      }));
    });
  });

  describe('approveRating', () => {
    it('should approve a pending rating', async () => {
      const pendingRating = { ...mockRating, status: RatingStatus.PENDING };
      const approvedRating = { ...pendingRating, status: RatingStatus.APPROVED };

      ratingRepository.findOne.mockResolvedValue(pendingRating);
      userRepository.findOne.mockResolvedValue({ id: 'supervisor-123', role: 'SUPERVISOR' });
      ratingRepository.save.mockResolvedValue(approvedRating);

      const result = await service.approveRating('rating-123', 'supervisor-123');

      expect(result.status).toBe(RatingStatus.APPROVED);
      expect(result.isVerified).toBe(true);
      expect(result.verifiedBy).toBe('supervisor-123');
    });

    it('should throw error if rating not found', async () => {
      ratingRepository.findOne.mockResolvedValue(null);

      await expect(service.approveRating('non-existent', 'supervisor-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw error if rating already approved', async () => {
      const approvedRating = { ...mockRating, status: RatingStatus.APPROVED };
      ratingRepository.findOne.mockResolvedValue(approvedRating);

      await expect(service.approveRating('rating-123', 'supervisor-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('rejectRating', () => {
    it('should reject a pending rating', async () => {
      const pendingRating = { ...mockRating, status: RatingStatus.PENDING };
      const rejectedRating = { ...pendingRating, status: RatingStatus.REJECTED };

      ratingRepository.findOne.mockResolvedValue(pendingRating);
      userRepository.findOne.mockResolvedValue({ id: 'supervisor-123', role: 'SUPERVISOR' });
      ratingRepository.save.mockResolvedValue(rejectedRating);

      const result = await service.rejectRating('rating-123', 'supervisor-123', 'Inappropriate content');

      expect(result.status).toBe(RatingStatus.REJECTED);
    });
  });

  describe('addVendorResponse', () => {
    it('should add vendor response to rating', async () => {
      const rating = { ...mockRating, status: RatingStatus.APPROVED };
      const ratingWithResponse = {
        ...rating,
        responseFromVendor: 'Thank you for your feedback',
        responseDate: new Date()
      };

      ratingRepository.findOne.mockResolvedValue(rating);
      ratingRepository.save.mockResolvedValue(ratingWithResponse);

      const result = await service.addVendorResponse('rating-123', 'vendor-123', 'Thank you for your feedback');

      expect(result.responseFromVendor).toBe('Thank you for your feedback');
      expect(result.responseDate).toBeDefined();
    });

    it('should throw error if vendor not authorized', async () => {
      const rating = { ...mockRating, vendorId: 'different-vendor' };
      ratingRepository.findOne.mockResolvedValue(rating);

      await expect(service.addVendorResponse('rating-123', 'vendor-123', 'Response'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('flagRating', () => {
    it('should flag a rating for review', async () => {
      ratingRepository.findOne.mockResolvedValue(mockRating);
      flagRepository.create.mockReturnValue({ id: 'flag-123' });
      flagRepository.save.mockResolvedValue({ id: 'flag-123' });
      ratingRepository.save.mockResolvedValue({ ...mockRating, reportCount: 1 });

      await expect(service.flagRating('rating-123', 'user-123', 'Inappropriate language', 'INAPPROPRIATE'))
        .resolves.not.toThrow();

      expect(flagRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ratingId: 'rating-123',
        flaggedBy: 'user-123',
        reason: 'Inappropriate language',
        flagType: 'INAPPROPRIATE'
      }));
    });
  });

  describe('getVendorAnalytics', () => {
    it('should return vendor analytics', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({
          average_rating: '4.2',
          total_ratings: '10',
          category_averages: JSON.stringify({
            QUALITY: 4.0,
            TIMELINESS: 4.5
          })
        })
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const analytics = await service.getVendorAnalytics('vendor-123', 'month');

      expect(analytics.averageRating).toBe(4.2);
      expect(analytics.totalRatings).toBe(10);
      expect(analytics.categoryAverages).toEqual({
        QUALITY: 4.0,
        TIMELINESS: 4.5
      });
    });
  });

  describe('getTopVendors', () => {
    it('should return top-rated vendors', async () => {
      const mockVendors = [
        {
          vendor: mockVendor,
          averageRating: 4.8,
          totalRatings: 15,
          categoryAverage: 4.7
        }
      ];

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        having: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockVendors)
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getTopVendors(5, RatingCategory.QUALITY, 5);

      expect(result).toHaveLength(1);
      expect(result[0].vendor).toBe(mockVendor);
      expect(result[0].averageRating).toBe(4.8);
    });
  });

  describe('getRatingTrends', () => {
    it('should return rating trends', async () => {
      const mockTrendData = [
        { week: '2024-01-01', rating: 4.2, count: 3 },
        { week: '2024-01-08', rating: 4.5, count: 5 }
      ];

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockTrendData)
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const trends = await service.getRatingTrends('vendor-123', 'month');

      expect(trends.weeklyData).toHaveLength(2);
      expect(trends.overallTrend).toBe(0.3); // 4.5 - 4.2
    });
  });

  describe('deleteRating', () => {
    it('should delete a rating', async () => {
      ratingRepository.findOne.mockResolvedValue(mockRating);
      ratingRepository.delete.mockResolvedValue({ affected: 1 });

      await expect(service.deleteRating('rating-123'))
        .resolves.not.toThrow();

      expect(ratingRepository.delete).toHaveBeenCalledWith('rating-123');
    });

    it('should throw error if rating not found', async () => {
      ratingRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteRating('non-existent'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('markRatingHelpful', () => {
    it('should increment helpful count', async () => {
      const rating = { ...mockRating, helpfulCount: 5 };
      const updatedRating = { ...rating, helpfulCount: 6 };

      ratingRepository.findOne.mockResolvedValue(rating);
      ratingRepository.save.mockResolvedValue(updatedRating);

      await service.markRatingHelpful('rating-123');

      expect(ratingRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        helpfulCount: 6
      }));
    });
  });

  describe('getAdminDashboard', () => {
    it('should return admin dashboard data', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({
          total_ratings: '100',
          pending_ratings: '5',
          flagged_ratings: '2',
          average_rating: '4.3'
        })
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const dashboard = await service.getAdminDashboard();

      expect(dashboard.totalRatings).toBe(100);
      expect(dashboard.pendingApproval).toBe(5);
      expect(dashboard.flaggedRatings).toBe(2);
      expect(dashboard.averageSystemRating).toBe(4.3);
    });
  });

  describe('exportRatings', () => {
    it('should export ratings in CSV format', async () => {
      ratingRepository.find.mockResolvedValue([mockRating]);

      const exportData = await service.exportRatings('vendor-123', 'csv', 'month');

      expect(exportData.format).toBe('csv');
      expect(exportData.content).toContain('Rating ID,Overall Rating,Review,Status');
      expect(exportData.filename).toContain('vendor-123-ratings-');
    });

    it('should export ratings in JSON format', async () => {
      ratingRepository.find.mockResolvedValue([mockRating]);

      const exportData = await service.exportRatings('vendor-123', 'json', 'month');

      expect(exportData.format).toBe('json');
      expect(exportData.content).toContain('"ratings"');
    });
  });

  describe('validateRatingRequest', () => {
    it('should validate correct rating request', () => {
      const request = {
        assignmentId: 'assignment-123',
        overallRating: 4.5,
        review: 'Good service'
      };

      expect(service['validateRatingRequest'](request)).toBe(true);
    });

    it('should reject invalid rating values', () => {
      const invalidRequests = [
        { overallRating: -1, review: 'Too low' },
        { overallRating: 6, review: 'Too high' },
        { overallRating: null, review: 'Missing rating' },
        { overallRating: 4.5, review: '' }, // Empty review
      ];

      invalidRequests.forEach(request => {
        expect(service['validateRatingRequest'](request)).toBe(false);
      });
    });
  });

  describe('updateVendorAverageRating', () => {
    it('should update vendor average rating', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({
          average_rating: '4.5',
          total_ratings: '20'
        })
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      vendorRepository.update.mockResolvedValue({ affected: 1 });

      await service['updateVendorAverageRating']('vendor-123');

      expect(vendorRepository.update).toHaveBeenCalledWith('vendor-123', {
        averageRating: 4.5,
        totalRatings: 20
      });
    });
  });

  describe('cron job methods', () => {
    it('should process pending ratings approval', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockRating])
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      ratingRepository.save.mockResolvedValue(mockRating);

      await service['processPendingRatingsApproval']();

      expect(ratingRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        status: RatingStatus.APPROVED,
        isVerified: true
      }));
    });

    it('should generate vendor rating summaries', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { vendor_id: 'vendor-123', average_rating: '4.2', total_ratings: '15' }
        ])
      };

      ratingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await service['generateVendorRatingSummaries']();

      // Should complete without errors
      expect(ratingRepository.createQueryBuilder).toHaveBeenCalled();
    });
  });
});