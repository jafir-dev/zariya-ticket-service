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
exports.ProcurementController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
const roles_guard_1 = require("../guards/roles.guard");
const user_entity_1 = require("../entities/user.entity");
const material_request_service_1 = require("../services/material-request.service");
const create_material_request_dto_1 = require("../dto/create-material-request.dto");
const update_material_request_status_dto_1 = require("../dto/update-material-request-status.dto");
const material_request_query_dto_1 = require("../dto/material-request-query.dto");
const material_request_response_dto_1 = require("../dto/material-request-response.dto");
let ProcurementController = class ProcurementController {
    constructor(materialRequestService) {
        this.materialRequestService = materialRequestService;
    }
    async getMaterialRequests(queryDto, req) {
        return this.materialRequestService.getMaterialRequests(queryDto, req.user);
    }
    async getMaterialRequestById(id, req) {
        return this.materialRequestService.getMaterialRequestById(id, req.user);
    }
    async getMaterialRequestStats(req) {
        return this.materialRequestService.getMaterialRequestStats(req.user);
    }
    async getDashboardData(req) {
        const [stats, recentRequests, urgentRequests] = await Promise.all([
            this.materialRequestService.getMaterialRequestStats(req.user),
            this.materialRequestService.getMaterialRequests({ limit: 10 }, req.user),
            this.materialRequestService.getUrgentRequests(req.user),
        ]);
        return {
            stats,
            recentRequests: recentRequests.requests,
            urgentRequests,
        };
    }
    async getAnalytics(req) {
        return this.materialRequestService.getProcurementAnalytics(req.user);
    }
    async createMaterialRequest(createDto, req) {
        return this.materialRequestService.createMaterialRequest(createDto, req.user.id);
    }
    async updateMaterialRequestStatus(id, updateDto, req) {
        return this.materialRequestService.updateMaterialRequestStatus(id, updateDto, req.user);
    }
    async deleteMaterialRequest(id, req) {
        await this.materialRequestService.deleteMaterialRequest(id, req.user);
        return { message: 'Material request deleted successfully' };
    }
    async getMaterialRequestsByTicketId(ticketId) {
        return this.materialRequestService.getMaterialRequestsByTicketId(ticketId);
    }
};
exports.ProcurementController = ProcurementController;
__decorate([
    (0, common_1.Get)('requests'),
    (0, swagger_1.ApiOperation)({ summary: 'Get material requests with filtering and pagination' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material requests retrieved successfully',
        type: 'object',
    }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [material_request_query_dto_1.MaterialRequestQueryDto, Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getMaterialRequests", null);
__decorate([
    (0, common_1.Get)('requests/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get material request by ID' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material request retrieved successfully',
        type: material_request_response_dto_1.MaterialRequestResponseDto,
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getMaterialRequestById", null);
__decorate([
    (0, common_1.Get)('requests/stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get material request statistics' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material request statistics retrieved successfully',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getMaterialRequestStats", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, swagger_1.ApiOperation)({ summary: 'Get procurement dashboard data' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Procurement dashboard data retrieved successfully',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getDashboardData", null);
__decorate([
    (0, common_1.Get)('analytics'),
    (0, swagger_1.ApiOperation)({ summary: 'Get procurement analytics data' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Procurement analytics data retrieved successfully',
    }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getAnalytics", null);
__decorate([
    (0, common_1.Post)('requests'),
    (0, swagger_1.ApiOperation)({ summary: 'Create new material request' }),
    (0, swagger_1.ApiResponse)({
        status: 201,
        description: 'Material request created successfully',
        type: material_request_response_dto_1.MaterialRequestResponseDto,
    }),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_material_request_dto_1.CreateMaterialRequestDto, Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "createMaterialRequest", null);
__decorate([
    (0, common_1.Put)('requests/:id/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Update material request status' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material request status updated successfully',
        type: material_request_response_dto_1.MaterialRequestResponseDto,
    }),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.PROCUREMENT),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_material_request_status_dto_1.UpdateMaterialRequestStatusDto, Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "updateMaterialRequestStatus", null);
__decorate([
    (0, common_1.Delete)('requests/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete material request' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material request deleted successfully',
    }),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "deleteMaterialRequest", null);
__decorate([
    (0, common_1.Get)('tickets/:ticketId/requests'),
    (0, swagger_1.ApiOperation)({ summary: 'Get material requests for a specific ticket' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Material requests retrieved successfully',
        type: [material_request_response_dto_1.MaterialRequestResponseDto],
    }),
    __param(0, (0, common_1.Param)('ticketId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ProcurementController.prototype, "getMaterialRequestsByTicketId", null);
exports.ProcurementController = ProcurementController = __decorate([
    (0, swagger_1.ApiTags)('procurement'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('procurement'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_entity_1.UserRole.PROCUREMENT, user_entity_1.UserRole.SUPERVISOR, user_entity_1.UserRole.TECHNICIAN),
    __metadata("design:paramtypes", [material_request_service_1.MaterialRequestService])
], ProcurementController);
//# sourceMappingURL=procurement.controller.js.map