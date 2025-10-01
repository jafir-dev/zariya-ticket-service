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
exports.SupervisorTicketListResponse = exports.SupervisorTicketResponse = exports.TicketAssignmentResponse = exports.MediaFileResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("../entities/ticket.entity");
const assignment_entity_1 = require("../entities/assignment.entity");
class MediaFileResponse {
}
exports.MediaFileResponse = MediaFileResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media file ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "filename", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File MIME type' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "mimeType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File size in bytes' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], MediaFileResponse.prototype, "fileSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File category' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Storage path' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "storagePath", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], MediaFileResponse.prototype, "createdAt", void 0);
class TicketAssignmentResponse {
}
exports.TicketAssignmentResponse = TicketAssignmentResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TicketAssignmentResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TicketAssignmentResponse.prototype, "technicianId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TicketAssignmentResponse.prototype, "technicianName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment status' }),
    (0, class_validator_1.IsEnum)(assignment_entity_1.AssignmentStatus),
    __metadata("design:type", String)
], TicketAssignmentResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment notes', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TicketAssignmentResponse.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], TicketAssignmentResponse.prototype, "assignedAt", void 0);
class SupervisorTicketResponse {
}
exports.SupervisorTicketResponse = SupervisorTicketResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket description' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'Ticket status' }),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketStatus),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketPriority, description: 'Ticket priority' }),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketPriority),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket category', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "propertyName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit number', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "unitNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Floor', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "floor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Area', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "area", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creator ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "creatorId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creator name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "creatorName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician ID', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "assigneeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician name', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "assigneeName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Supervisor ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "supervisorId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Supervisor name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SupervisorTicketResponse.prototype, "supervisorName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current assignment', required: false }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", TicketAssignmentResponse)
], SupervisorTicketResponse.prototype, "currentAssignment", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media files', type: [MediaFileResponse] }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], SupervisorTicketResponse.prototype, "mediaFiles", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], SupervisorTicketResponse.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], SupervisorTicketResponse.prototype, "updatedAt", void 0);
class SupervisorTicketListResponse {
}
exports.SupervisorTicketListResponse = SupervisorTicketListResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of tickets' }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], SupervisorTicketListResponse.prototype, "tickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total count of tickets' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SupervisorTicketListResponse.prototype, "total", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current page number' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SupervisorTicketListResponse.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of items per page' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SupervisorTicketListResponse.prototype, "limit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of pages' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SupervisorTicketListResponse.prototype, "totalPages", void 0);
//# sourceMappingURL=supervisor-ticket-response.dto.js.map