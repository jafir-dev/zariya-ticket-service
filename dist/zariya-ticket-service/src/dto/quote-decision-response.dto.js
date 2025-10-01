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
exports.QuoteDecisionResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("../entities/ticket.entity");
const quote_entity_1 = require("../entities/quote.entity");
class QuoteDecisionResponse {
}
exports.QuoteDecisionResponse = QuoteDecisionResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Success status of the operation' }),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], QuoteDecisionResponse.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket ID associated with the quote' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QuoteDecisionResponse.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ticket_entity_1.TicketStatus, description: 'New ticket status after decision' }),
    (0, class_validator_1.IsEnum)(ticket_entity_1.TicketStatus),
    __metadata("design:type", String)
], QuoteDecisionResponse.prototype, "newStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: quote_entity_1.QuoteStatus, description: 'New quote status after decision' }),
    (0, class_validator_1.IsEnum)(quote_entity_1.QuoteStatus),
    __metadata("design:type", String)
], QuoteDecisionResponse.prototype, "quoteStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Timestamp of the decision' }),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], QuoteDecisionResponse.prototype, "updatedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'List of notification channels where the decision was sent',
        example: ['email', 'push_notification']
    }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], QuoteDecisionResponse.prototype, "notificationsSent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Performance metrics for the quote decision operation',
        required: false
    }),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], QuoteDecisionResponse.prototype, "performanceMetrics", void 0);
//# sourceMappingURL=quote-decision-response.dto.js.map