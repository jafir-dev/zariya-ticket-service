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
exports.MaterialRequest = exports.MaterialRequestStatus = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("./ticket.entity");
const user_entity_1 = require("./user.entity");
var MaterialRequestStatus;
(function (MaterialRequestStatus) {
    MaterialRequestStatus["REQUESTED"] = "REQUESTED";
    MaterialRequestStatus["ACKNOWLEDGED"] = "ACKNOWLEDGED";
    MaterialRequestStatus["ORDERED"] = "ORDERED";
    MaterialRequestStatus["MATERIALS_READY"] = "MATERIALS_READY";
    MaterialRequestStatus["CANCELLED"] = "CANCELLED";
})(MaterialRequestStatus || (exports.MaterialRequestStatus = MaterialRequestStatus = {}));
let MaterialRequest = class MaterialRequest {
};
exports.MaterialRequest = MaterialRequest;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material request unique identifier' }),
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], MaterialRequest.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    (0, typeorm_1.Column)({ name: 'ticket_id', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "ticketId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ticket_entity_1.Ticket, (ticket) => ticket.materialRequests, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'ticket_id' }),
    __metadata("design:type", ticket_entity_1.Ticket)
], MaterialRequest.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User who requested the materials' }),
    (0, typeorm_1.Column)({ name: 'requested_by', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "requestedBy", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.materialRequests, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'requested_by' }),
    __metadata("design:type", user_entity_1.User)
], MaterialRequest.prototype, "requester", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material request title' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of materials needed' }),
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quantity needed' }),
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2, default: 1 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(999999.99),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], MaterialRequest.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit of measurement' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "unit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit price', required: false }),
    (0, typeorm_1.Column)({ name: 'unit_price', type: 'decimal', precision: 10, scale: 2, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(999999.99),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], MaterialRequest.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total cost', required: false }),
    (0, typeorm_1.Column)({ name: 'total_cost', type: 'decimal', precision: 10, scale: 2, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Max)(99999999.99),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], MaterialRequest.prototype, "totalCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: MaterialRequestStatus, description: 'Current request status' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: MaterialRequestStatus,
        default: MaterialRequestStatus.REQUESTED,
    }),
    (0, typeorm_1.Index)(['status']),
    (0, class_validator_1.IsEnum)(MaterialRequestStatus),
    __metadata("design:type", String)
], MaterialRequest.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Additional notes', required: false }),
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MaterialRequest.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], MaterialRequest.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], MaterialRequest.prototype, "updatedAt", void 0);
exports.MaterialRequest = MaterialRequest = __decorate([
    (0, typeorm_1.Entity)('material_requests'),
    (0, typeorm_1.Index)(['status', 'createdAt']),
    (0, typeorm_1.Index)(['ticketId']),
    (0, typeorm_1.Index)(['requestedBy'])
], MaterialRequest);
//# sourceMappingURL=material-request.entity.js.map