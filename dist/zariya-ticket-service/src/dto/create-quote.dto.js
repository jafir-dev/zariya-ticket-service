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
exports.CreateQuoteRequest = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class CreateQuoteRequest {
}
exports.CreateQuoteRequest = CreateQuoteRequest;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Labor cost for the quote',
        example: 150.00,
        minimum: 0,
        maximum: 999999.99,
    }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0, { message: 'Labor cost cannot be negative' }),
    (0, class_validator_1.Max)(999999.99, { message: 'Labor cost cannot exceed $999,999.99' }),
    __metadata("design:type", Number)
], CreateQuoteRequest.prototype, "laborCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Material cost for the quote',
        example: 75.50,
        minimum: 0,
        maximum: 999999.99,
    }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0, { message: 'Material cost cannot be negative' }),
    (0, class_validator_1.Max)(999999.99, { message: 'Material cost cannot exceed $999,999.99' }),
    __metadata("design:type", Number)
], CreateQuoteRequest.prototype, "materialCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Detailed description of the work and materials',
        example: 'Repair leaking kitchen faucet including new faucet assembly, plumber putty, and 1 hour labor',
        maxLength: 2000,
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(10, { message: 'Description must be at least 10 characters long' }),
    (0, class_validator_1.MaxLength)(2000, { message: 'Description cannot exceed 2000 characters' }),
    __metadata("design:type", String)
], CreateQuoteRequest.prototype, "description", void 0);
//# sourceMappingURL=create-quote.dto.js.map