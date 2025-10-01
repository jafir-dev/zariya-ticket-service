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
exports.Ticket = exports.TicketPriority = exports.TicketStatus = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const media_file_entity_1 = require("./media-file.entity");
const user_entity_1 = require("./user.entity");
const assignment_entity_1 = require("./assignment.entity");
const quote_entity_1 = require("./quote.entity");
const material_request_entity_1 = require("./material-request.entity");
const invoice_entity_1 = require("./invoice.entity");
var TicketStatus;
(function (TicketStatus) {
    TicketStatus["NEW"] = "NEW";
    TicketStatus["ASSIGNED"] = "ASSIGNED";
    TicketStatus["IN_PROGRESS"] = "IN_PROGRESS";
    TicketStatus["PENDING_QUOTE_APPROVAL"] = "PENDING_QUOTE_APPROVAL";
    TicketStatus["QUOTE_APPROVED"] = "QUOTE_APPROVED";
    TicketStatus["QUOTE_DECLINED"] = "QUOTE_DECLINED";
    TicketStatus["QUOTE_EXPIRED"] = "QUOTE_EXPIRED";
    TicketStatus["COMPLETED"] = "COMPLETED";
    TicketStatus["CANCELLED"] = "CANCELLED";
})(TicketStatus || (exports.TicketStatus = TicketStatus = {}));
var TicketPriority;
(function (TicketPriority) {
    TicketPriority["LOW"] = "LOW";
    TicketPriority["MEDIUM"] = "MEDIUM";
    TicketPriority["HIGH"] = "HIGH";
    TicketPriority["URGENT"] = "URGENT";
})(TicketPriority || (exports.TicketPriority = TicketPriority = {}));
let Ticket = class Ticket {
};
exports.Ticket = Ticket;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket unique identifier' }),
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Ticket.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detailed description of the issue' }),
    (0, typeorm_1.Column)({ type: 'text' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: TicketStatus, description: 'Current ticket status' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: TicketStatus,
        default: TicketStatus.NEW,
    }),
    (0, typeorm_1.Index)(['status']),
    (0, class_validator_1.IsEnum)(TicketStatus),
    __metadata("design:type", String)
], Ticket.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: TicketPriority, description: 'Ticket priority level' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: TicketPriority,
        default: TicketPriority.MEDIUM,
    }),
    (0, class_validator_1.IsEnum)(TicketPriority),
    __metadata("design:type", String)
], Ticket.prototype, "priority", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket category', required: false }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of user who created the ticket' }),
    (0, typeorm_1.Column)({ name: 'creator_id', type: 'varchar', length: 36 }),
    (0, typeorm_1.Index)(['creatorId']),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "creatorId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.createdTickets, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'creator_id' }),
    __metadata("design:type", user_entity_1.User)
], Ticket.prototype, "creator", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of assigned technician', required: false }),
    (0, typeorm_1.Column)({ name: 'assignee_id', type: 'varchar', length: 36, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "assigneeId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.assignedTickets, { onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'assignee_id' }),
    __metadata("design:type", user_entity_1.User)
], Ticket.prototype, "assignee", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of responsible supervisor' }),
    (0, typeorm_1.Column)({ name: 'supervisor_id', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "supervisorId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.supervisedTickets, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'supervisor_id' }),
    __metadata("design:type", user_entity_1.User)
], Ticket.prototype, "supervisor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property ID' }),
    (0, typeorm_1.Column)({ name: 'property_id', type: 'varchar', length: 36 }),
    (0, typeorm_1.Index)(['propertyId']),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "propertyId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    (0, typeorm_1.Column)({ name: 'property_name', type: 'varchar', length: 255 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "propertyName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Unit number', required: false }),
    (0, typeorm_1.Column)({ name: 'unit_number', type: 'varchar', length: 50, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "unitNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Floor', required: false }),
    (0, typeorm_1.Column)({ name: 'floor', type: 'varchar', length: 50, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "floor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Area within property', required: false }),
    (0, typeorm_1.Column)({ name: 'area', type: 'varchar', length: 100, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "area", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'OTP for completion verification', required: false }),
    (0, typeorm_1.Column)({ name: 'completion_otp', type: 'varchar', length: 10, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], Ticket.prototype, "completionOtp", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => media_file_entity_1.MediaFile, (mediaFile) => mediaFile.ticket, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Ticket.prototype, "mediaFiles", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => assignment_entity_1.TicketAssignment, (assignment) => assignment.ticket, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Ticket.prototype, "assignments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => quote_entity_1.Quote, (quote) => quote.ticket, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Ticket.prototype, "quotes", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => material_request_entity_1.MaterialRequest, (request) => request.ticket, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Ticket.prototype, "materialRequests", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => invoice_entity_1.Invoice, (invoice) => invoice.ticket, { cascade: true }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], Ticket.prototype, "invoices", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Creation timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    (0, typeorm_1.Index)(['createdAt']),
    __metadata("design:type", Date)
], Ticket.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    (0, typeorm_1.Index)(['updatedAt']),
    __metadata("design:type", Date)
], Ticket.prototype, "updatedAt", void 0);
exports.Ticket = Ticket = __decorate([
    (0, typeorm_1.Entity)('tickets'),
    (0, typeorm_1.Index)(['status', 'createdAt']),
    (0, typeorm_1.Index)(['creatorId', 'createdAt']),
    (0, typeorm_1.Index)(['propertyId', 'status'])
], Ticket);
//# sourceMappingURL=ticket.entity.js.map