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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorRatingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const vendor_rating_service_1 = require("../services/vendor-rating.service");
const vendor_rating_entity_1 = require("../entities/vendor-rating.entity");
let VendorRatingController = class VendorRatingController {
    constructor(ratingService) {
        this.ratingService = ratingService;
    }
    async createRating(req, request) {
        const raterId = req.user.userId;
        return await this.ratingService.createRating(raterId, request);
    }
    async getVendorRatings(vendorId, page = 1, limit = 10, source, status) {
        try {
            const result = await this.ratingService.getVendorRatings(vendorId, { page, limit, source, status });
            return {
                success: true,
                data: result,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getVendorAnalytics(vendorId, period = 'month') {
        try {
            const analytics = await this.ratingService.getVendorAnalytics(vendorId, period);
            return {
                success: true,
                data: analytics,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async approveRating(ratingId, req) {
        const approverId = req.user.userId;
        return await this.ratingService.approveRating(ratingId, approverId);
    }
    async rejectRating(ratingId, req, body) {
        const approverId = req.user.userId;
        return await this.ratingService.rejectRating(ratingId, approverId, body.reason);
    }
    async addVendorResponse(ratingId, req, body) {
        const vendorId = req.user.userId;
        return await this.ratingService.addVendorResponse(ratingId, vendorId, body.response);
    }
    async flagRating(ratingId, req, body) {
        try {
            const flaggedBy = req.user.userId;
            await this.ratingService.flagRating(ratingId, flaggedBy, body.reason, body.flagType);
            return {
                success: true,
                message: 'Rating flagged for review',
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getPendingRatings(page = 1, limit = 20) {
        try {
            const result = await this.ratingService.getPendingRatings(page, limit);
            return {
                success: true,
                data: result,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getTopVendors(limit = 10, category, minRatings = 5) {
        try {
            const topVendors = await this.ratingService.getTopVendors(limit, category, minRatings);
            return {
                success: true,
                data: topVendors,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getRatingTrends(vendorId, period = 'month') {
        try {
            const trends = await this.ratingService.getRatingTrends(vendorId, period);
            return {
                success: true,
                data: trends,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getVendorRatingSummary(vendorId) {
        try {
            const summary = await this.ratingService.getVendorRatingSummary(vendorId);
            return {
                success: true,
                data: summary,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async deleteRating(ratingId) {
        try {
            await this.ratingService.deleteRating(ratingId);
            return {
                success: true,
                message: 'Rating deleted successfully',
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async markRatingHelpful(ratingId) {
        try {
            await this.ratingService.markRatingHelpful(ratingId);
            return {
                success: true,
                message: 'Rating marked as helpful',
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async getAdminDashboard() {
        try {
            const dashboard = await this.ratingService.getAdminDashboard();
            return {
                success: true,
                data: dashboard,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
    async exportRatings(vendorId, format = 'csv', period = 'month') {
        try {
            const exportData = await this.ratingService.exportRatings(vendorId, format, period);
            return {
                success: true,
                data: exportData,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
            };
        }
    }
};
exports.VendorRatingController = VendorRatingController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new vendor rating' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                assignmentId: { type: 'string', example: 'assignment-uuid-123' },
                overallRating: { type: 'number', example: 4.5, minimum: 0, maximum: 5 },
                categoryRatings: {
                    type: 'object',
                    example: {
                        QUALITY: 4.0,
                        TIMELINESS: 5.0,
                        PROFESSIONALISM: 4.5,
                        COMMUNICATION: 4.0,
                        VALUE: 4.5
                    }
                },
                review: { type: 'string', example: 'Great service, very professional and timely' },
                tags: { type: 'array', items: { type: 'string' }, example: ['punctual', 'professional'] },
                isAnonymous: { type: 'boolean', example: false }
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Rating created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid rating request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Assignment not found' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "createRating", null);
__decorate([
    (0, common_1.Get)('vendor/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get ratings for a specific vendor' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: 'number', example: 1 }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: 'number', example: 10 }),
    (0, swagger_1.ApiQuery)({ name: 'source', required: false, enum: vendor_rating_entity_1.RatingSource }),
    (0, swagger_1.ApiQuery)({ name: 'status', required: false, enum: vendor_rating_entity_1.RatingStatus }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Ratings retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vendor not found' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('source')),
    __param(4, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number, String, String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getVendorRatings", null);
__decorate([
    (0, common_1.Get)('analytics/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get rating analytics for a vendor' }),
    (0, swagger_1.ApiQuery)({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Analytics retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getVendorAnalytics", null);
__decorate([
    (0, common_1.Put)(':ratingId/approve'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Approve a pending rating' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating approved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Rating cannot be approved' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "approveRating", null);
__decorate([
    (0, common_1.Put)(':ratingId/reject'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Reject a pending rating' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                reason: { type: 'string', example: 'Rating violates our review guidelines' }
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating rejected successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Rating cannot be rejected' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "rejectRating", null);
__decorate([
    (0, common_1.Post)(':ratingId/respond'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Add vendor response to a rating' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                response: { type: 'string', example: 'Thank you for your feedback. We strive to improve our service.' }
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Response added successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Not authorized to respond to this rating' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "addVendorResponse", null);
__decorate([
    (0, common_1.Post)(':ratingId/flag'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.VENDOR),
    (0, swagger_1.ApiOperation)({ summary: 'Flag a rating for review' }),
    (0, swagger_1.ApiBody)({ schema: {
            type: 'object',
            properties: {
                reason: { type: 'string', example: 'This review contains inappropriate language' },
                flagType: { type: 'string', enum: ['INAPPROPRIATE', 'SPAM', 'FAKE', 'HARASSMENT', 'OTHER'], example: 'INAPPROPRIATE' }
            },
        } }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Rating flagged successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid flag request' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "flagRating", null);
__decorate([
    (0, common_1.Get)('pending/approval'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get ratings pending approval' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: 'number', example: 1 }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: 'number', example: 20 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Pending ratings retrieved successfully' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getPendingRatings", null);
__decorate([
    (0, common_1.Get)('top/vendors'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get top-rated vendors' }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: 'number', example: 10 }),
    (0, swagger_1.ApiQuery)({ name: 'category', required: false, enum: vendor_rating_entity_1.RatingCategory }),
    (0, swagger_1.ApiQuery)({ name: 'minRatings', required: false, type: 'number', example: 5 }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Top vendors retrieved successfully' }),
    __param(0, (0, common_1.Query)('limit')),
    __param(1, (0, common_1.Query)('category')),
    __param(2, (0, common_1.Query)('minRatings')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, String, Number]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getTopVendors", null);
__decorate([
    (0, common_1.Get)('trending/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get rating trends for a vendor' }),
    (0, swagger_1.ApiQuery)({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating trends retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getRatingTrends", null);
__decorate([
    (0, common_1.Get)('summary/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get vendor rating summary' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating summary retrieved successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getVendorRatingSummary", null);
__decorate([
    (0, common_1.Delete)(':ratingId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a rating (admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating deleted successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "deleteRating", null);
__decorate([
    (0, common_1.Post)('helpful/:ratingId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.TENANT, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Mark a rating as helpful' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Rating marked as helpful' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Rating not found' }),
    __param(0, (0, common_1.Param)('ratingId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "markRatingHelpful", null);
__decorate([
    (0, common_1.Get)('admin/dashboard'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get admin rating dashboard' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Dashboard data retrieved successfully' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "getAdminDashboard", null);
__decorate([
    (0, common_1.Get)('export/:vendorId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.VENDOR, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Export vendor ratings data' }),
    (0, swagger_1.ApiQuery)({ name: 'format', required: false, enum: ['csv', 'json'], example: 'csv' }),
    (0, swagger_1.ApiQuery)({ name: 'period', required: false, enum: ['week', 'month', 'quarter', 'year'], example: 'month' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Ratings data exported successfully' }),
    __param(0, (0, common_1.Param)('vendorId')),
    __param(1, (0, common_1.Query)('format')),
    __param(2, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], VendorRatingController.prototype, "exportRatings", null);
exports.VendorRatingController = VendorRatingController = __decorate([
    (0, swagger_1.ApiTags)('vendor-ratings'),
    (0, common_1.Controller)('api/vendor-ratings'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [vendor_rating_service_1.VendorRatingService])
], VendorRatingController);
//# sourceMappingURL=vendor-rating.controller.js.map