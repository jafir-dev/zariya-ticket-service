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
exports.TechnicianTicketListResponse = exports.TechnicianTicketResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const ticket_entity_1 = require("../../entities/ticket.entity");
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
    __metadata("design:type", typeof (_a = typeof ticket_entity_1.TicketStatus !== "undefined" && ticket_entity_1.TicketStatus) === "function" ? _a : Object)
], TechnicianTicketResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketPriority, description: 'Ticket priority level' }),
    __metadata("design:type", typeof (_b = typeof ticket_entity_1.TicketPriority !== "undefined" && ticket_entity_1.TicketPriority) === "function" ? _b : Object)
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