"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var VendorRatingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorRatingService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const schedule_1 = require("@nestjs/schedule");
const vendor_rating_entity_1 = require("../entities/vendor-rating.entity");
const vendor_rating_entity_2 = require("../entities/vendor-rating.entity");
const assignment_entity_1 = require("../entities/assignment.entity");
const vendor_profile_entity_1 = require("../entities/vendor-profile.entity");
const user_entity_1 = require("../entities/user.entity");
const assignment_entity_2 = require("../entities/assignment.entity");
let VendorRatingService = VendorRatingService_1 = class VendorRatingService {
    constructor(ratingRepository, flagRepository, assignmentRepository, vendorRepository, userRepository) {
        this.ratingRepository = ratingRepository;
        this.flagRepository = flagRepository;
        this.assignmentRepository = assignmentRepository;
        this.vendorRepository = vendorRepository;
        this.userRepository = userRepository;
        this.logger = new common_1.Logger(VendorRatingService_1.name);
    }
    async createRating(raterId, request) {
        try {
            if (!this.validateRatingRequest(request)) {
                throw new common_1.BadRequestException('Invalid rating request data');
            }
            const assignment = await this.assignmentRepository.findOne({
                where: { id: request.assignmentId },
                relations: ['vendor', 'ticket'],
            });
            if (!assignment) {
                throw new common_1.NotFoundException('Assignment not found');
            }
            if (assignment.status !== assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED) {
                throw new common_1.BadRequestException('Assignment must be completed before rating can be submitted');
            }
            if (!this.canUserRateAssignment(raterId, assignment)) {
                throw new common_1.BadRequestException('User is not authorized to rate this assignment');
            }
            const existingRating = await this.ratingRepository.findOne({
                where: {
                    assignmentId: request.assignmentId,
                    raterId,
                },
            });
            if (existingRating) {
                throw new common_1.ConflictException('User has already rated this assignment');
            }
            const source = this.determineRatingSource(raterId, assignment);
            const rating = this.ratingRepository.create({
                vendorId: assignment.vendorId,
                assignmentId: request.assignmentId,
                raterId,
                source,
                overallRating: request.overallRating,
                categoryRatings: request.categoryRatings || {},
                review: request.review,
                tags: request.tags || [],
                status: vendor_rating_entity_1.RatingStatus.PENDING,
                metadata: {
                    ...request.metadata,
                    completionTime: this.calculateCompletionTime(assignment),
                    responseTime: this.calculateResponseTime(assignment),
                },
                isAnonymous: request.isAnonymous || false,
            });
            const savedRating = await this.ratingRepository.save(rating);
            await this.updateVendorAverageRating(assignment.vendorId);
            this.logger.log(`Rating created for assignment ${request.assignmentId} by user ${raterId}`);
            return {
                success: true,
                data: savedRating,
                message: 'Rating submitted successfully and pending review',
            };
        }
        catch (error) {
            this.logger.error('Failed to create rating:', error);
            return {
                success: false,
                error: error.message || 'Failed to create rating',
            };
        }
    }
    validateRatingRequest(request) {
        return (request.assignmentId &&
            request.overallRating >= 1 &&
            request.overallRating <= 5 &&
            (!request.categoryRatings || this.validateCategoryRatings(request.categoryRatings)) &&
            (!request.review || request.review.length <= 2000) &&
            (!request.tags || request.tags.length <= 10));
    }
    validateCategoryRatings(categoryRatings) {
        if (!categoryRatings)
            return true;
        for (const [category, rating] of Object.entries(categoryRatings)) {
            if (!Object.values(vendor_rating_entity_1.RatingCategory).includes(category)) {
                return false;
            }
            if (typeof rating !== 'number' || rating < 1 || rating > 5) {
                return false;
            }
        }
        return true;
    }
    canUserRateAssignment(userId, assignment) {
        if (assignment.ticket.creatorId === userId) {
            return true;
        }
        if (assignment.supervisorId === userId) {
            return true;
        }
        return false;
    }
    determineRatingSource(userId, assignment) {
        if (assignment.ticket.creatorId === userId) {
            return vendor_rating_entity_1.RatingSource.TENANT;
        }
        if (assignment.supervisorId === userId) {
            return vendor_rating_entity_1.RatingSource.SUPERVISOR;
        }
        return vendor_rating_entity_1.RatingSource.SYSTEM;
    }
    calculateCompletionTime(assignment) {
        if (!assignment.createdAt || !assignment.updatedAt) {
            return 0;
        }
        return (assignment.updatedAt.getTime() - assignment.createdAt.getTime()) / (1000 * 60 * 60);
    }
    calculateResponseTime(assignment) {
        return 0;
    }
    async getVendorRatings(vendorId, filters) {
        try {
            const queryBuilder = this.ratingRepository
                .createQueryBuilder('rating')
                .leftJoinAndSelect('rating.rater', 'rater')
                .leftJoinAndSelect('rating.assignment', 'assignment')
                .leftJoinAndSelect('assignment.ticket', 'ticket')
                .where('rating.vendorId = :vendorId', { vendorId });
            if (filters) {
                if (filters.status) {
                    queryBuilder.andWhere('rating.status = :status', { status: filters.status });
                }
                if (filters.source) {
                    queryBuilder.andWhere('rating.source = :source', { source: filters.source });
                }
                if (filters.minRating) {
                    queryBuilder.andWhere('rating.overallRating >= :minRating', { minRating: filters.minRating });
                }
                if (filters.maxRating) {
                    queryBuilder.andWhere('rating.overallRating <= :maxRating', { maxRating: filters.maxRating });
                }
                if (filters.startDate) {
                    queryBuilder.andWhere('rating.createdAt >= :startDate', { startDate: filters.startDate });
                }
                if (filters.endDate) {
                    queryBuilder.andWhere('rating.createdAt <= :endDate', { endDate: filters.endDate });
                }
            }
            queryBuilder.orderBy('rating.createdAt', 'DESC');
            if (filters?.limit) {
                queryBuilder.limit(filters.limit);
            }
            if (filters?.offset) {
                queryBuilder.offset(filters.offset);
            }
            const [ratings, total] = await queryBuilder.getManyAndCount();
            return { ratings, total };
        }
        catch (error) {
            this.logger.error('Failed to get vendor ratings:', error);
            throw error;
        }
    }
    async getVendorRatingAnalytics(vendorId, period = 'month') {
        try {
            const allRatings = await this.ratingRepository.find({
                where: {
                    vendorId,
                    status: vendor_rating_entity_1.RatingStatus.APPROVED,
                },
            });
            const totalRatings = allRatings.length;
            const averageRating = totalRatings > 0
                ? allRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalRatings
                : 0;
            const categoryAverages = {};
            const categoryTotals = {};
            allRatings.forEach(rating => {
                if (rating.categoryRatings) {
                    Object.entries(rating.categoryRatings).forEach(([category, value]) => {
                        if (!categoryTotals[category]) {
                            categoryTotals[category] = { sum: 0, count: 0 };
                        }
                        categoryTotals[category].sum += value;
                        categoryTotals[category].count += 1;
                    });
                }
            });
            Object.entries(categoryTotals).forEach(([category, totals]) => {
                categoryAverages[category] = totals.sum / totals.count;
            });
            const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            allRatings.forEach(rating => {
                const roundedRating = Math.round(rating.overallRating);
                if (roundedRating >= 1 && roundedRating <= 5) {
                    ratingDistribution[roundedRating]++;
                }
            });
            const trendData = await this.calculateRatingTrend(vendorId, period);
            const tagCounts = new Map();
            allRatings.forEach(rating => {
                if (rating.tags) {
                    rating.tags.forEach(tag => {
                        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
                    });
                }
            });
            const topTags = Array.from(tagCounts.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([tag, count]) => ({ tag, count }));
            const respondedRatings = allRatings.filter(r => r.responseFromVendor);
            const responseRate = totalRatings > 0 ? (respondedRatings.length / totalRatings) * 100 : 0;
            const averageResponseTime = respondedRatings.length > 0
                ? respondedRatings.reduce((sum, r) => {
                    if (r.responseDate && r.createdAt) {
                        return sum + (r.responseDate.getTime() - r.createdAt.getTime()) / (1000 * 60 * 60 * 24);
                    }
                    return sum;
                }, 0) / respondedRatings.length
                : 0;
            return {
                vendorId,
                totalRatings,
                averageRating,
                categoryAverages,
                ratingDistribution,
                trendData,
                topTags,
                responseRate,
                averageResponseTime,
            };
        }
        catch (error) {
            this.logger.error('Failed to get vendor rating analytics:', error);
            throw error;
        }
    }
    async calculateRatingTrend(vendorId, period) {
        const now = new Date();
        let startDate;
        let groupBy;
        switch (period) {
            case 'month':
                startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
                groupBy = 'month';
                break;
            case 'quarter':
                startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
                groupBy = 'quarter';
                break;
            case 'year':
                startDate = new Date(now.getFullYear() - 4, 0, 1);
                groupBy = 'year';
                break;
        }
        const ratings = await this.ratingRepository.find({
            where: {
                vendorId,
                status: vendor_rating_entity_1.RatingStatus.APPROVED,
                createdAt: (0, typeorm_2.Between)(startDate, now),
            },
            order: { createdAt: 'ASC' },
        });
        const periodGroups = new Map();
        ratings.forEach(rating => {
            const periodKey = this.getPeriodKey(rating.createdAt, groupBy);
            if (!periodGroups.has(periodKey)) {
                periodGroups.set(periodKey, { ratings: [], count: 0 });
            }
            const group = periodGroups.get(periodKey);
            group.ratings.push(rating.overallRating);
            group.count++;
        });
        return Array.from(periodGroups.entries()).map(([period, group]) => ({
            period,
            rating: group.ratings.reduce((sum, r) => sum + r, 0) / group.ratings.length,
            count: group.count,
        }));
    }
    getPeriodKey(date, groupBy) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        switch (groupBy) {
            case 'month':
                return `${year}-${month}`;
            case 'quarter':
                const quarter = Math.floor(date.getMonth() / 3) + 1;
                return `${year}-Q${quarter}`;
            case 'year':
                return String(year);
            default:
                return `${year}-${month}`;
        }
    }
    async updateVendorAverageRating(vendorId) {
        try {
            const approvedRatings = await this.ratingRepository.find({
                where: {
                    vendorId,
                    status: vendor_rating_entity_1.RatingStatus.APPROVED,
                },
            });
            const totalRatings = approvedRatings.length;
            const averageRating = totalRatings > 0
                ? approvedRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalRatings
                : 0;
            await this.vendorRepository.update(vendorId, {
                averageRating: Math.round(averageRating * 100) / 100,
                completedAssignments: totalRatings,
            });
            this.logger.debug(`Updated vendor ${vendorId} average rating to ${averageRating}`);
        }
        catch (error) {
            this.logger.error(`Failed to update vendor average rating for ${vendorId}:`, error);
        }
    }
    async approveRating(ratingId, approverId) {
        try {
            const rating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            if (!rating) {
                throw new common_1.NotFoundException('Rating not found');
            }
            if (rating.status !== vendor_rating_entity_1.RatingStatus.PENDING) {
                throw new common_1.BadRequestException('Rating is not pending approval');
            }
            await this.ratingRepository.update(ratingId, {
                status: vendor_rating_entity_1.RatingStatus.APPROVED,
                isVerified: true,
                verifiedBy: approverId,
                verifiedAt: new Date(),
            });
            await this.updateVendorAverageRating(rating.vendorId);
            const updatedRating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            return {
                success: true,
                data: updatedRating,
                message: 'Rating approved successfully',
            };
        }
        catch (error) {
            this.logger.error('Failed to approve rating:', error);
            return {
                success: false,
                error: error.message || 'Failed to approve rating',
            };
        }
    }
    async rejectRating(ratingId, approverId, reason) {
        try {
            const rating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            if (!rating) {
                throw new common_1.NotFoundException('Rating not found');
            }
            if (rating.status !== vendor_rating_entity_1.RatingStatus.PENDING) {
                throw new common_1.BadRequestException('Rating is not pending approval');
            }
            await this.ratingRepository.update(ratingId, {
                status: vendor_rating_entity_1.RatingStatus.REJECTED,
                isVerified: true,
                verifiedBy: approverId,
                verifiedAt: new Date(),
            });
            const updatedRating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            return {
                success: true,
                data: updatedRating,
                message: 'Rating rejected successfully',
            };
        }
        catch (error) {
            this.logger.error('Failed to reject rating:', error);
            return {
                success: false,
                error: error.message || 'Failed to reject rating',
            };
        }
    }
    async flagRating(ratingId, flaggedBy, reason, flagType = 'OTHER') {
        try {
            const rating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            if (!rating) {
                throw new common_1.NotFoundException('Rating not found');
            }
            const flag = this.flagRepository.create({
                ratingId,
                flaggedBy,
                reason,
                flagType,
            });
            await this.flagRepository.save(flag);
            const reportCount = await this.flagRepository.count({
                where: { ratingId, isResolved: false },
            });
            if (reportCount >= 3) {
                await this.ratingRepository.update(ratingId, {
                    status: vendor_rating_entity_1.RatingStatus.FLAGGED,
                    reportCount,
                });
            }
            return {
                success: true,
                message: 'Rating flagged successfully',
            };
        }
        catch (error) {
            this.logger.error('Failed to flag rating:', error);
            return {
                success: false,
                message: error.message || 'Failed to flag rating',
            };
        }
    }
    async respondToRating(ratingId, vendorId, response) {
        try {
            const rating = await this.ratingRepository.findOne({
                where: { id: ratingId, vendorId },
            });
            if (!rating) {
                throw new common_1.NotFoundException('Rating not found or unauthorized');
            }
            await this.ratingRepository.update(ratingId, {
                responseFromVendor: response,
                responseDate: new Date(),
            });
            const updatedRating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            return {
                success: true,
                data: updatedRating,
                message: 'Response submitted successfully',
            };
        }
        catch (error) {
            this.logger.error('Failed to respond to rating:', error);
            return {
                success: false,
                error: error.message || 'Failed to respond to rating',
            };
        }
    }
    async markRatingAsHelpful(ratingId, userId) {
        try {
            await this.ratingRepository.increment({ id: ratingId }, 'helpfulCount', 1);
            const rating = await this.ratingRepository.findOne({
                where: { id: ratingId },
            });
            return {
                success: true,
                helpfulCount: rating?.helpfulCount || 0,
            };
        }
        catch (error) {
            this.logger.error('Failed to mark rating as helpful:', error);
            return {
                success: false,
                helpfulCount: 0,
            };
        }
    }
    async getPendingRatings(filters) {
        try {
            const queryBuilder = this.ratingRepository
                .createQueryBuilder('rating')
                .leftJoinAndSelect('rating.rater', 'rater')
                .leftJoinAndSelect('rating.vendor', 'vendor')
                .leftJoinAndSelect('rating.assignment', 'assignment')
                .where('rating.status = :status', { status: vendor_rating_entity_1.RatingStatus.PENDING })
                .orderBy('rating.createdAt', 'ASC');
            if (filters?.limit) {
                queryBuilder.limit(filters.limit);
            }
            if (filters?.offset) {
                queryBuilder.offset(filters.offset);
            }
            const [ratings, total] = await queryBuilder.getManyAndCount();
            return { ratings, total };
        }
        catch (error) {
            this.logger.error('Failed to get pending ratings:', error);
            throw error;
        }
    }
    async getTopRatedVendors(limit = 10, specialization) {
        try {
            const queryBuilder = this.vendorRepository
                .createQueryBuilder('vendor')
                .leftJoin('vendor.ratings', 'rating')
                .select([
                'vendor',
                'AVG(rating.overallRating) as averageRating',
                'COUNT(rating.id) as totalRatings',
            ])
                .where('vendor.approvalStatus = :status', { status: 'APPROVED' })
                .andWhere('rating.status = :ratingStatus', { ratingStatus: vendor_rating_entity_1.RatingStatus.APPROVED })
                .groupBy('vendor.id')
                .having('COUNT(rating.id) >= :minRatings', { minRatings: 5 })
                .orderBy('averageRating', 'DESC')
                .limit(limit);
            if (specialization) {
                queryBuilder.andWhere(':specialization = ANY(vendor.specializations)', { specialization });
            }
            const results = await queryBuilder.getRawMany();
            return results.map(result => ({
                vendor: result.vendor,
                averageRating: parseFloat(result.averageRating),
                totalRatings: parseInt(result.totalRatings),
            }));
        }
        catch (error) {
            this.logger.error('Failed to get top rated vendors:', error);
            throw error;
        }
    }
    async getReviewSummary(vendorId) {
        try {
            const approvedRatings = await this.ratingRepository.find({
                where: {
                    vendorId,
                    status: vendor_rating_entity_1.RatingStatus.APPROVED,
                },
                order: { createdAt: 'DESC' },
                take: 50,
            });
            const totalReviews = approvedRatings.length;
            const averageRating = totalReviews > 0
                ? approvedRatings.reduce((sum, r) => sum + r.overallRating, 0) / totalReviews
                : 0;
            const recommendedCount = approvedRatings.filter(r => r.overallRating >= 4).length;
            const recommendedPercentage = totalReviews > 0 ? (recommendedCount / totalReviews) * 100 : 0;
            const positiveReviews = approvedRatings.filter(r => r.overallRating >= 4 && r.review);
            const positiveWords = positiveReviews.flatMap(r => r.review?.toLowerCase().split(/\s+/) || []);
            const commonProspects = this.extractCommonPhrases(positiveWords, ['professional', 'timely', 'quality', 'excellent', 'recommend']);
            const negativeReviews = approvedRatings.filter(r => r.overallRating <= 2 && r.review);
            const negativeWords = negativeReviews.flatMap(r => r.review?.toLowerCase().split(/\s+/) || []);
            const commonComplaints = this.extractCommonPhrases(negativeWords, ['late', 'unprofessional', 'poor', 'expensive', 'rude']);
            return {
                totalReviews,
                averageRating,
                recommendedPercentage,
                recentReviews: approvedRatings.slice(0, 10),
                commonProspects,
                commonComplaints,
            };
        }
        catch (error) {
            this.logger.error('Failed to get review summary:', error);
            throw error;
        }
    }
    extractCommonPhrases(words, commonTerms) {
        const wordCounts = new Map();
        words.forEach(word => {
            if (commonTerms.some(term => word.includes(term))) {
                wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
            }
        });
        return Array.from(wordCounts.entries())
            .filter(([, count]) => count >= 2)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([word]) => word);
    }
    async updateAllVendorRatings() {
        try {
            const vendors = await this.vendorRepository.find({
                where: { status: vendor_profile_entity_1.VendorStatus.APPROVED },
            });
            this.logger.log(`Updating ratings for ${vendors.length} vendors`);
            for (const vendor of vendors) {
                try {
                    await this.updateVendorAverageRating(vendor.userId);
                }
                catch (error) {
                    this.logger.error(`Failed to update rating for vendor ${vendor.userId}:`, error);
                }
            }
            this.logger.log('Vendor rating update completed');
        }
        catch (error) {
            this.logger.error('Failed to update all vendor ratings:', error);
        }
    }
    async processRatingAnalytics() {
        try {
            this.logger.debug('Processing rating analytics...');
        }
        catch (error) {
            this.logger.error('Failed to process rating analytics:', error);
        }
    }
};
exports.VendorRatingService = VendorRatingService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorRatingService.prototype, "updateAllVendorRatings", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorRatingService.prototype, "processRatingAnalytics", null);
exports.VendorRatingService = VendorRatingService = VendorRatingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(vendor_rating_entity_1.VendorRating)),
    __param(1, (0, typeorm_1.InjectRepository)(vendor_rating_entity_2.VendorRatingFlag)),
    __param(2, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(3, (0, typeorm_1.InjectRepository)(vendor_profile_entity_1.VendorProfile)),
    __param(4, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], VendorRatingService);
//# sourceMappingURL=vendor-rating.service.js.map