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
var _a, _b, _c;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketStatusUpdateResponse = exports.UpdateTicketStatusRequest = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("../../entities/ticket.entity");
class UpdateTicketStatusRequest {
}
exports.UpdateTicketStatusRequest = UpdateTicketStatusRequest;
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: [ticket_entity_1.TicketStatus.IN_PROGRESS, ticket_entity_1.TicketStatus.COMPLETED],
        description: 'New ticket status',
    }),
    (0, class_validator_1.IsEnum)([ticket_entity_1.TicketStatus.IN_PROGRESS, ticket_entity_1.TicketStatus.COMPLETED]),
    __metadata("design:type", Object)
], UpdateTicketStatusRequest.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Completion notes',
        required: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(10, { message: 'Completion notes must be at least 10 characters long' }),
    (0, class_validator_1.MaxLength)(2000, { message: 'Completion notes cannot exceed 2000 characters' }),
    __metadata("design:type", String)
], UpdateTicketStatusRequest.prototype, "completionNotes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Final media file URLs for completion',
        required: false,
        type: [String],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.IsUrl)({}, { each: true, message: 'Each media file URL must be a valid URL' }),
    (0, class_validator_1.MaxLength)(10, { message: 'Maximum 10 media files allowed' }),
    __metadata("design:type", Array)
], UpdateTicketStatusRequest.prototype, "finalMediaFiles", void 0);
class TicketStatusUpdateResponse {
}
exports.TicketStatusUpdateResponse = TicketStatusUpdateResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Operation success status' }),
    __metadata("design:type", Boolean)
], TicketStatusUpdateResponse.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket ID' }),
    __metadata("design:type", String)
], TicketStatusUpdateResponse.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'New ticket status' }),
    __metadata("design:type", typeof (_c = typeof ticket_entity_1.TicketStatus !== "undefined" && ticket_entity_1.TicketStatus) === "function" ? _c : Object)
], TicketStatusUpdateResponse.prototype, "newStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Update timestamp' }),
    __metadata("design:type", Date)
], TicketStatusUpdateResponse.prototype, "updatedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'IDs of sent notifications',
        required: false,
        type: [String],
    }),
    __metadata("design:type", Array)
], TicketStatusUpdateResponse.prototype, "notificationsSent", void 0);
//# sourceMappingURL=update-status.dto.js.map