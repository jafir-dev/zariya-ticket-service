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
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TechnicianTicketQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("../../entities/ticket.entity");
class TechnicianTicketQueryDto {
}
exports.TechnicianTicketQueryDto = TechnicianTicketQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: ticket_entity_1.TicketStatus,
        description: 'Filter by ticket status',
        required: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketStatus),
    __metadata("design:type", typeof (_a = typeof ticket_entity_1.TicketStatus !== "undefined" && ticket_entity_1.TicketStatus) === "function" ? _a : Object)
], TechnicianTicketQueryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: ticket_entity_1.TicketPriority,
        description: 'Filter by ticket priority',
        required: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketPriority),
    __metadata("design:type", typeof (_b = typeof ticket_entity_1.TicketPriority !== "undefined" && ticket_entity_1.TicketPriority) === "function" ? _b : Object)
], TechnicianTicketQueryDto.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Filter by property ID',
        required: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Page number for pagination',
        required: false,
        default: 1,
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Number)
], TechnicianTicketQueryDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Number of items per page',
        required: false,
        default: 10,
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Number)
], TechnicianTicketQueryDto.prototype, "limit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Sort by field',
        required: false,
        default: 'createdAt',
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "sortBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Sort order',
        enum: ['ASC', 'DESC'],
        required: false,
        default: 'DESC',
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], TechnicianTicketQueryDto.prototype, "sortOrder", void 0);
//# sourceMappingURL=technician-ticket-query.dto.js.map