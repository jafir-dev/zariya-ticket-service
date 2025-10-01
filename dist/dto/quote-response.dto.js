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
exports.QuoteResponse = void 0;
const swagger_1 = require("@nestjs/swagger");
const quote_entity_1 = require("../entities/quote.entity");
class QuoteResponse {
}
exports.QuoteResponse = QuoteResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote unique identifier' }),
    __metadata("design:type", String)
], QuoteResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    __metadata("design:type", String)
], QuoteResponse.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Labor cost' }),
    __metadata("design:type", Number)
], QuoteResponse.prototype, "laborCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material cost' }),
    __metadata("design:type", Number)
], QuoteResponse.prototype, "materialCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total cost (labor + material)' }),
    __metadata("design:type", Number)
], QuoteResponse.prototype, "totalCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote description' }),
    __metadata("design:type", String)
], QuoteResponse.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: quote_entity_1.QuoteStatus, description: 'Quote status' }),
    __metadata("design:type", String)
], QuoteResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    __metadata("design:type", Date)
], QuoteResponse.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Approval timestamp', required: false }),
    __metadata("design:type", Date)
], QuoteResponse.prototype, "approvedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of user who approved/declined the quote', required: false }),
    __metadata("design:type", String)
], QuoteResponse.prototype, "approvedBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote expiration date', required: false }),
    __metadata("design:type", Date)
], QuoteResponse.prototype, "expiresAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    __metadata("design:type", Date)
], QuoteResponse.prototype, "updatedAt", void 0);
//# sourceMappingURL=quote-response.dto.js.map