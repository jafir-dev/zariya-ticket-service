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
exports.CreateMaterialRequestDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
class CreateMaterialRequestDto {
    constructor() {
        this.quantity = 1;
    }
}
exports.CreateMaterialRequestDto = CreateMaterialRequestDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaterialRequestDto.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material request title' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaterialRequestDto.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of materials needed', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaterialRequestDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quantity needed', default: 1 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(999999.99),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateMaterialRequestDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit of measurement' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaterialRequestDto.prototype, "unit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit price', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(999999.99),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateMaterialRequestDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total cost', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(99999999.99),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateMaterialRequestDto.prototype, "totalCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Additional notes', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaterialRequestDto.prototype, "notes", void 0);
//# sourceMappingURL=create-material-request.dto.js.map