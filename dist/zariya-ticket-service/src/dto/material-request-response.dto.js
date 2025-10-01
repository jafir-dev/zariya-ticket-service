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
exports.MaterialRequestResponseDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const material_request_entity_1 = require("../entities/material-request.entity");
class MaterialRequestResponseDto {
    constructor(materialRequest) {
        this.id = materialRequest.id;
        this.ticketId = materialRequest.ticketId;
        this.requestedBy = materialRequest.requestedBy;
        this.title = materialRequest.title;
        this.description = materialRequest.description;
        this.quantity = materialRequest.quantity;
        this.unit = materialRequest.unit;
        this.unitPrice = materialRequest.unitPrice;
        this.totalCost = materialRequest.totalCost;
        this.status = materialRequest.status;
        this.notes = materialRequest.notes;
        this.createdAt = materialRequest.createdAt;
        this.updatedAt = materialRequest.updatedAt;
    }
}
exports.MaterialRequestResponseDto = MaterialRequestResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material request unique identifier' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User who requested the materials' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "requestedBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material request title' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of materials needed', required: false }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quantity needed' }),
    __metadata("design:type", Number)
], MaterialRequestResponseDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit of measurement' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "unit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit price', required: false }),
    __metadata("design:type", Number)
], MaterialRequestResponseDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total cost', required: false }),
    __metadata("design:type", Number)
], MaterialRequestResponseDto.prototype, "totalCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: material_request_entity_1.MaterialRequestStatus, description: 'Current request status' }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Additional notes', required: false }),
    __metadata("design:type", String)
], MaterialRequestResponseDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    __metadata("design:type", Date)
], MaterialRequestResponseDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    __metadata("design:type", Date)
], MaterialRequestResponseDto.prototype, "updatedAt", void 0);
//# sourceMappingURL=material-request-response.dto.js.map