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
exports.TechnicianTicketListResponse = exports.TechnicianTicketResponse = exports.TechnicianTicketQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const ticket_entity_1 = require("../entities/ticket.entity");
const class_validator_1 = require("class-validator");
class TechnicianTicketQueryDto {
    constructor() {
        this.page = 1;
        this.limit = 10;
        this.sortBy = 'createdAt';
        this.sortOrder = 'DESC';
    }
}
exports.TechnicianTicketQueryDto = TechnicianTicketQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Page number', required: false, default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], TechnicianTicketQueryDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of items per page', required: false, default: 10 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], TechnicianTicketQueryDto.prototype, "limit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'Filter by status', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketStatus),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketPriority, description: 'Filter by priority', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketPriority),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Filter by category', required: false }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Filter by property ID', required: false }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Sort field', required: false, default: 'createdAt' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "sortBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Sort order', required: false, default: 'DESC' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "sortOrder", void 0);
class TechnicianTicketResponse {
}
exports.TechnicianTicketResponse = TechnicianTicketResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket unique identifier' }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of the issue' }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'Current ticket status' }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketPriority, description: 'Ticket priority level' }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket category', required: false }),
    __metadata("design:type", String)
], TechnicianTicketResponse.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creator information' }),
    __metadata("design:type", Object)
], TechnicianTicketResponse.prototype, "creator", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property information' }),
    __metadata("design:type", Object)
], TechnicianTicketResponse.prototype, "property", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Supervisor information' }),
    __metadata("design:type", Object)
], TechnicianTicketResponse.prototype, "supervisor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment information' }),
    __metadata("design:type", Object)
], TechnicianTicketResponse.prototype, "assignment", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media files count' }),
    __metadata("design:type", Number)
], TechnicianTicketResponse.prototype, "mediaFilesCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    __metadata("design:type", Date)
], TechnicianTicketResponse.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    __metadata("design:type", Date)
], TechnicianTicketResponse.prototype, "updatedAt", void 0);
class TechnicianTicketListResponse {
}
exports.TechnicianTicketListResponse = TechnicianTicketListResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of tickets assigned to technician' }),
    __metadata("design:type", Array)
], TechnicianTicketListResponse.prototype, "tickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Pagination information' }),
    __metadata("design:type", Object)
], TechnicianTicketListResponse.prototype, "pagination", void 0);
//# sourceMappingURL=technician-ticket-response.dto.js.map