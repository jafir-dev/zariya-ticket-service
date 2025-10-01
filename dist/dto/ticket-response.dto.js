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
exports.TicketResponse = exports.UserSummaryResponse = exports.MediaFileResponse = exports.TicketLocationResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const ticket_entity_1 = require("../entities/ticket.entity");
class TicketLocationResponse {
}
exports.TicketLocationResponse = TicketLocationResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property ID' }),
    __metadata("design:type", String)
], TicketLocationResponse.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    __metadata("design:type", String)
], TicketLocationResponse.prototype, "propertyName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit number', required: false }),
    __metadata("design:type", String)
], TicketLocationResponse.prototype, "unitNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Floor number', required: false }),
    __metadata("design:type", String)
], TicketLocationResponse.prototype, "floor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Area within property', required: false }),
    __metadata("design:type", String)
], TicketLocationResponse.prototype, "area", void 0);
class MediaFileResponse {
}
exports.MediaFileResponse = MediaFileResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media file unique identifier' }),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Original filename' }),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "originalFilename", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'MIME type' }),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "mimeType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File size in bytes' }),
    __metadata("design:type", Number)
], MediaFileResponse.prototype, "fileSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media file category' }),
    __metadata("design:type", String)
], MediaFileResponse.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Upload timestamp' }),
    __metadata("design:type", Date)
], MediaFileResponse.prototype, "createdAt", void 0);
class UserSummaryResponse {
}
exports.UserSummaryResponse = UserSummaryResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User unique identifier' }),
    __metadata("design:type", String)
], UserSummaryResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User email address' }),
    __metadata("design:type", String)
], UserSummaryResponse.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User full name' }),
    __metadata("design:type", String)
], UserSummaryResponse.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User role' }),
    __metadata("design:type", String)
], UserSummaryResponse.prototype, "role", void 0);
class TicketResponse {
}
exports.TicketResponse = TicketResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket unique identifier' }),
    __metadata("design:type", String)
], TicketResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    __metadata("design:type", String)
], TicketResponse.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of the issue' }),
    __metadata("design:type", String)
], TicketResponse.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Current ticket status' }),
    __metadata("design:type", String)
], TicketResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket priority level' }),
    __metadata("design:type", String)
], TicketResponse.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket category', required: false }),
    __metadata("design:type", String)
], TicketResponse.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket location information' }),
    __metadata("design:type", TicketLocationResponse)
], TicketResponse.prototype, "location", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User who created the ticket' }),
    __metadata("design:type", UserSummaryResponse)
], TicketResponse.prototype, "creator", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician', required: false }),
    __metadata("design:type", UserSummaryResponse)
], TicketResponse.prototype, "assignee", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Responsible supervisor' }),
    __metadata("design:type", UserSummaryResponse)
], TicketResponse.prototype, "supervisor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated media files' }),
    __metadata("design:type", Array)
], TicketResponse.prototype, "mediaFiles", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    __metadata("design:type", Date)
], TicketResponse.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    __metadata("design:type", Date)
], TicketResponse.prototype, "updatedAt", void 0);
//# sourceMappingURL=ticket-response.dto.js.map