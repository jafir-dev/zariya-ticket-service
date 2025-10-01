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
exports.Quote = exports.QuoteStatus = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("./ticket.entity");
const invoice_entity_1 = require("./invoice.entity");
var QuoteStatus;
(function (QuoteStatus) {
    QuoteStatus["PENDING"] = "PENDING";
    QuoteStatus["APPROVED"] = "APPROVED";
    QuoteStatus["DECLINED"] = "DECLINED";
    QuoteStatus["EXPIRED"] = "EXPIRED";
})(QuoteStatus || (exports.QuoteStatus = QuoteStatus = {}));
let Quote = class Quote {
};
exports.Quote = Quote;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote unique identifier' }),
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Quote.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    (0, typeorm_1.Column)({ name: 'ticket_id', type: 'varchar', length: 36 }),
    (0, typeorm_1.Index)(['ticketId']),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Quote.prototype, "ticketId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ticket_entity_1.Ticket, (ticket) => ticket.quotes, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'ticket_id' }),
    __metadata("design:type", ticket_entity_1.Ticket)
], Quote.prototype, "ticket", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => invoice_entity_1.Invoice, (invoice) => invoice.quote, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Quote.prototype, "invoices", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Labor cost' }),
    (0, typeorm_1.Column)({ name: 'labor_cost', type: 'decimal', precision: 10, scale: 2 }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    __metadata("design:type", Number)
], Quote.prototype, "laborCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Material cost' }),
    (0, typeorm_1.Column)({ name: 'material_cost', type: 'decimal', precision: 10, scale: 2 }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    __metadata("design:type", Number)
], Quote.prototype, "materialCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total cost (labor + material)' }),
    (0, typeorm_1.Column)({ name: 'total_cost', type: 'decimal', precision: 10, scale: 2 }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    __metadata("design:type", Number)
], Quote.prototype, "totalCost", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote description' }),
    (0, typeorm_1.Column)({ type: 'text' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Quote.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: QuoteStatus, description: 'Quote status' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: QuoteStatus,
        default: QuoteStatus.PENDING,
    }),
    (0, typeorm_1.Index)(['status']),
    (0, class_validator_1.IsEnum)(QuoteStatus),
    __metadata("design:type", String)
], Quote.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    (0, typeorm_1.Index)(['createdAt']),
    __metadata("design:type", Date)
], Quote.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Approval timestamp', required: false }),
    (0, typeorm_1.Column)({ name: 'approved_at', type: 'timestamp', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], Quote.prototype, "approvedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of user who approved/declined the quote', required: false }),
    (0, typeorm_1.Column)({ name: 'approved_by', type: 'varchar', length: 36, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Quote.prototype, "approvedBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Quote expiration date for approval', required: false }),
    (0, typeorm_1.Column)({ name: 'expires_at', type: 'timestamp', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], Quote.prototype, "expiresAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    (0, typeorm_1.Index)(['updatedAt']),
    __metadata("design:type", Date)
], Quote.prototype, "updatedAt", void 0);
exports.Quote = Quote = __decorate([
    (0, typeorm_1.Entity)('quotes'),
    (0, typeorm_1.Index)(['ticketId']),
    (0, typeorm_1.Index)(['status', 'createdAt'])
], Quote);
//# sourceMappingURL=quote.entity.js.map