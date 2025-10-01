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
var DashboardController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_entity_1 = require("../entities/user.entity");
const dashboard_service_1 = require("../services/dashboard.service");
let DashboardController = DashboardController_1 = class DashboardController {
    constructor(dashboardService) {
        this.dashboardService = dashboardService;
        this.logger = new common_1.Logger(DashboardController_1.name);
    }
    async getFMCDashboard(req, fmcId, startDate, endDate) {
        this.logger.log(`FMC dashboard request by user ${req.user.id}`);
        const targetFmcId = fmcId || req.user.fmcId;
        if (!targetFmcId) {
            throw new common_1.NotFoundException('FMC ID not found. Please provide fmcId parameter or ensure user profile has FMC association.');
        }
        return this.dashboardService.getFMCDashboard(targetFmcId, req.user);
    }
    async getPropertyDashboard(propertyId, req, startDate, endDate) {
        this.logger.log(`Property dashboard request for property ${propertyId} by user ${req.user.id}`);
        return this.dashboardService.getPropertyDashboard(propertyId, req.user);
    }
    async refreshFMCDashboard(req, fmcId) {
        this.logger.log(`FMC dashboard refresh request by user ${req.user.id}`);
        const targetFmcId = fmcId || req.user.fmcId;
        if (!targetFmcId) {
            throw new common_1.NotFoundException('FMC ID not found. Please provide fmcId parameter or ensure user profile has FMC association.');
        }
        await this.dashboardService.clearDashboardCache(targetFmcId);
        return {
            message: 'FMC dashboard cache refreshed successfully',
            fmcId: targetFmcId,
        };
    }
    async refreshPropertyDashboard(propertyId, req) {
        this.logger.log(`Property dashboard refresh request for property ${propertyId} by user ${req.user.id}`);
        await this.dashboardService.clearDashboardCache(undefined, propertyId);
        return {
            message: 'Property dashboard cache refreshed successfully',
            propertyId,
        };
    }
};
exports.DashboardController = DashboardController;
__decorate([
    (0, common_1.Get)('fmc'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Get FMC Head portfolio dashboard' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'FMC dashboard data retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Access denied' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'FMC not found' }),
    (0, swagger_1.ApiQuery)({ name: 'fmcId', required: false, description: 'FMC ID (optional, will use from user profile if not provided)' }),
    (0, swagger_1.ApiQuery)({ name: 'startDate', required: false, description: 'Filter by start date (YYYY-MM-DD)' }),
    (0, swagger_1.ApiQuery)({ name: 'endDate', required: false, description: 'Filter by end date (YYYY-MM-DD)' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('fmcId')),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "getFMCDashboard", null);
__decorate([
    (0, common_1.Get)('properties/:propertyId'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.BUILDING_OWNER),
    (0, swagger_1.ApiOperation)({ summary: 'Get property-specific dashboard' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Property dashboard data retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Access denied' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Property not found' }),
    (0, swagger_1.ApiQuery)({ name: 'startDate', required: false, description: 'Filter by start date (YYYY-MM-DD)' }),
    (0, swagger_1.ApiQuery)({ name: 'endDate', required: false, description: 'Filter by end date (YYYY-MM-DD)' }),
    __param(0, (0, common_1.Param)('propertyId')),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Query)('startDate')),
    __param(3, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, String]),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "getPropertyDashboard", null);
__decorate([
    (0, common_1.Get)('fmc/refresh'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh FMC dashboard cache' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Dashboard cache refreshed successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Access denied' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('fmcId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "refreshFMCDashboard", null);
__decorate([
    (0, common_1.Get)('properties/:propertyId/refresh'),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.FMC_HEAD, user_entity_1.UserRole.BUILDING_OWNER),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh property dashboard cache' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Property dashboard cache refreshed successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Access denied' }),
    __param(0, (0, common_1.Param)('propertyId')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "refreshPropertyDashboard", null);
exports.DashboardController = DashboardController = DashboardController_1 = __decorate([
    (0, swagger_1.ApiTags)('Dashboard'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('dashboard'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [dashboard_service_1.DashboardService])
], DashboardController);
//# sourceMappingURL=dashboard.controller.js.map