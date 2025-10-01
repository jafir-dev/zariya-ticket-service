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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TechnicianStatsResponse = exports.AssignmentHistoryResponse = exports.AssignmentListResponse = exports.AssignmentResponse = exports.AssignmentUserResponse = exports.AssignmentTicketResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const assignment_entity_1 = require("../entities/assignment.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
class AssignmentTicketResponse {
}
exports.AssignmentTicketResponse = AssignmentTicketResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket description' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'Ticket status' }),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketStatus),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketPriority, description: 'Ticket priority' }),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketPriority),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "propertyName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit number', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "unitNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Floor', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "floor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Area', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentTicketResponse.prototype, "area", void 0);
class AssignmentUserResponse {
}
exports.AssignmentUserResponse = AssignmentUserResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignmentUserResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User email' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentUserResponse.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User first name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentUserResponse.prototype, "firstName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User last name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentUserResponse.prototype, "lastName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User role' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentUserResponse.prototype, "role", void 0);
class AssignmentResponse {
}
exports.AssignmentResponse = AssignmentResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignmentResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment status' }),
    (0, class_validator_1.IsEnum)(assignment_entity_1.AssignmentStatus),
    __metadata("design:type", String)
], AssignmentResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment notes', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignmentResponse.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment creation timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], AssignmentResponse.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment update timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], AssignmentResponse.prototype, "updatedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket' }),
    __metadata("design:type", AssignmentTicketResponse)
], AssignmentResponse.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Supervisor who made the assignment' }),
    __metadata("design:type", AssignmentUserResponse)
], AssignmentResponse.prototype, "supervisor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician' }),
    __metadata("design:type", AssignmentUserResponse)
], AssignmentResponse.prototype, "technician", void 0);
class AssignmentListResponse {
}
exports.AssignmentListResponse = AssignmentListResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of assignments' }),
    __metadata("design:type", Array)
], AssignmentListResponse.prototype, "assignments", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total count of assignments' }),
    __metadata("design:type", Number)
], AssignmentListResponse.prototype, "total", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current page number' }),
    __metadata("design:type", Number)
], AssignmentListResponse.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of items per page' }),
    __metadata("design:type", Number)
], AssignmentListResponse.prototype, "limit", void 0);
class AssignmentHistoryResponse {
}
exports.AssignmentHistoryResponse = AssignmentHistoryResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of historical assignments' }),
    __metadata("design:type", Array)
], AssignmentHistoryResponse.prototype, "assignments", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total count of assignments' }),
    __metadata("design:type", Number)
], AssignmentHistoryResponse.prototype, "total", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment statistics' }),
    __metadata("design:type", Object)
], AssignmentHistoryResponse.prototype, "stats", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current page number' }),
    __metadata("design:type", Number)
], AssignmentHistoryResponse.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of items per page' }),
    __metadata("design:type", Number)
], AssignmentHistoryResponse.prototype, "limit", void 0);
class TechnicianStatsResponse {
}
exports.TechnicianStatsResponse = TechnicianStatsResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of assignments' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "total", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of completed assignments' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "completed", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of declined assignments' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "declined", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Average completion time in hours' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "avgCompletionTime", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Completion rate percentage' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "completionRate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current active assignments count' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], TechnicianStatsResponse.prototype, "activeAssignments", void 0);
//# sourceMappingURL=assignment-response.dto.js.map