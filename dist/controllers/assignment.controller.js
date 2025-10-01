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
exports.AssignmentController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const assignment_service_1 = require("../services/assignment.service");
const assignment_entity_1 = require("../entities/assignment.entity");
let AssignmentController = class AssignmentController {
    constructor(assignmentService) {
        this.assignmentService = assignmentService;
    }
    async getTechnicianAssignments(status, page, limit, req) {
        const technicianId = req.user.userId;
        const result = await this.assignmentService.getTechnicianAssignments(technicianId, status, page || 1, limit || 10);
        return {
            success: true,
            message: 'Assignments retrieved successfully',
            data: {
                assignments: result.assignments,
                pagination: {
                    page: page || 1,
                    limit: limit || 10,
                    total: result.total,
                    pages: Math.ceil(result.total / (limit || 10)),
                },
            },
        };
    }
    async getAssignmentHistory(page, limit, req) {
        const technicianId = req.user.userId;
        const result = await this.assignmentService.getAssignmentHistory(technicianId, page || 1, limit || 10);
        return {
            success: true,
            message: 'Assignment history retrieved successfully',
            data: result,
        };
    }
    async acceptAssignment(assignmentId, req) {
        const technicianId = req.user.userId;
        const assignment = await this.assignmentService.acceptAssignment(assignmentId, technicianId);
        return {
            success: true,
            message: 'Assignment accepted successfully',
            data: assignment,
        };
    }
    async declineAssignment(assignmentId, body, req) {
        const technicianId = req.user.userId;
        const assignment = await this.assignmentService.declineAssignment(assignmentId, technicianId, body.reason);
        return {
            success: true,
            message: 'Assignment declined successfully',
            data: assignment,
        };
    }
    async reassignTicket(ticketId, body, req) {
        const supervisorId = req.user.userId;
        const assignment = await this.assignmentService.reassignTicket(ticketId, body.technicianId, supervisorId, body.notes);
        return {
            success: true,
            message: 'Ticket reassigned successfully',
            data: assignment,
        };
    }
    async cancelAssignment(assignmentId, body, req) {
        const supervisorId = req.user.userId;
        await this.assignmentService.cancelAssignment(assignmentId, supervisorId, body.reason);
        return {
            success: true,
            message: 'Assignment cancelled successfully',
        };
    }
    async getTechnicianStats(req) {
        const technicianId = req.user.userId;
        const result = await this.assignmentService.getAssignmentHistory(technicianId, 1, 1000);
        return {
            success: true,
            message: 'Technician statistics retrieved successfully',
            data: result.stats,
        };
    }
};
exports.AssignmentController = AssignmentController;
__decorate([
    (0, common_1.Get)('technician'),
    (0, swagger_1.ApiOperation)({ summary: 'Get assignments for current technician' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Assignments retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiQuery)({ name: 'status', required: false, enum: Object.values(assignment_entity_1.AssignmentStatus) }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "getTechnicianAssignments", null);
__decorate([
    (0, common_1.Get)('technician/history'),
    (0, swagger_1.ApiOperation)({ summary: 'Get assignment history for current technician' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Assignment history retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "getAssignmentHistory", null);
__decorate([
    (0, common_1.Put)(':id/accept'),
    (0, swagger_1.ApiOperation)({ summary: 'Accept assignment (Technician only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Assignment accepted successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Assignment not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Cannot accept assignment' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Assignment ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "acceptAssignment", null);
__decorate([
    (0, common_1.Put)(':id/decline'),
    (0, swagger_1.ApiOperation)({ summary: 'Decline assignment (Technician only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Assignment declined successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Assignment not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Cannot decline assignment' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Assignment ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "declineAssignment", null);
__decorate([
    (0, common_1.Post)('reassign/:ticketId'),
    (0, swagger_1.ApiOperation)({ summary: 'Reassign ticket to different technician (Supervisor only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.CREATED, description: 'Ticket reassigned successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Ticket or technician not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Invalid reassignment request' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.CONFLICT, description: 'Technician at maximum capacity' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiParam)({ name: 'ticketId', description: 'Ticket ID' }),
    __param(0, (0, common_1.Param)('ticketId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "reassignTicket", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Cancel assignment (Supervisor only)' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Assignment cancelled successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.NOT_FOUND, description: 'Assignment not found' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.BAD_REQUEST, description: 'Cannot cancel assignment' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.FORBIDDEN, description: 'Insufficient permissions' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Assignment ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "cancelAssignment", null);
__decorate([
    (0, common_1.Get)('stats/technician'),
    (0, swagger_1.ApiOperation)({ summary: 'Get technician assignment statistics' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.OK, description: 'Statistics retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: common_1.HttpStatus.UNAUTHORIZED, description: 'Unauthorized' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AssignmentController.prototype, "getTechnicianStats", null);
exports.AssignmentController = AssignmentController = __decorate([
    (0, swagger_1.ApiTags)('assignments'),
    (0, common_1.Controller)('assignments'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [assignment_service_1.AssignmentService])
], AssignmentController);
//# sourceMappingURL=assignment.controller.js.map