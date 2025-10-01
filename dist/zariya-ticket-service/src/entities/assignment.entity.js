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
exports.TicketAssignment = exports.AssignmentStatus = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("./ticket.entity");
const user_entity_1 = require("./user.entity");
var AssignmentStatus;
(function (AssignmentStatus) {
    AssignmentStatus["PENDING"] = "PENDING";
    AssignmentStatus["ACCEPTED"] = "ACCEPTED";
    AssignmentStatus["DECLINED"] = "DECLINED";
    AssignmentStatus["IN_PROGRESS"] = "IN_PROGRESS";
    AssignmentStatus["COMPLETED"] = "COMPLETED";
    AssignmentStatus["VENDOR_ASSIGNED"] = "VENDOR_ASSIGNED";
    AssignmentStatus["VENDOR_IN_PROGRESS"] = "VENDOR_IN_PROGRESS";
    AssignmentStatus["VENDOR_COMPLETED"] = "VENDOR_COMPLETED";
})(AssignmentStatus || (exports.AssignmentStatus = AssignmentStatus = {}));
let TicketAssignment = class TicketAssignment {
};
exports.TicketAssignment = TicketAssignment;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment unique identifier' }),
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], TicketAssignment.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID' }),
    (0, typeorm_1.Column)({ name: 'ticket_id', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsUUID)(),
    (0, typeorm_1.Index)(['ticketId']),
    __metadata("design:type", String)
], TicketAssignment.prototype, "ticketId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ticket_entity_1.Ticket, (ticket) => ticket.assignments, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'ticket_id' }),
    __metadata("design:type", ticket_entity_1.Ticket)
], TicketAssignment.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Supervisor who made the assignment' }),
    (0, typeorm_1.Column)({ name: 'supervisor_id', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsUUID)(),
    (0, typeorm_1.Index)(['supervisorId']),
    __metadata("design:type", String)
], TicketAssignment.prototype, "supervisorId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.supervisorAssignments),
    (0, typeorm_1.JoinColumn)({ name: 'supervisor_id' }),
    __metadata("design:type", user_entity_1.User)
], TicketAssignment.prototype, "supervisor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician (optional if vendor assigned)' }),
    (0, typeorm_1.Column)({ name: 'technician_id', type: 'varchar', length: 36, nullable: true }),
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsOptional)(),
    (0, typeorm_1.Index)(['technicianId']),
    __metadata("design:type", String)
], TicketAssignment.prototype, "technicianId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.technicianAssignments),
    (0, typeorm_1.JoinColumn)({ name: 'technician_id' }),
    __metadata("design:type", user_entity_1.User)
], TicketAssignment.prototype, "technician", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned vendor (optional if technician assigned)' }),
    (0, typeorm_1.Column)({ name: 'vendor_id', type: 'varchar', length: 36, nullable: true }),
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsOptional)(),
    (0, typeorm_1.Index)(['vendorId']),
    __metadata("design:type", String)
], TicketAssignment.prototype, "vendorId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, (user) => user.vendorAssignments),
    (0, typeorm_1.JoinColumn)({ name: 'vendor_id' }),
    __metadata("design:type", user_entity_1.User)
], TicketAssignment.prototype, "vendor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: AssignmentStatus, description: 'Assignment status' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: AssignmentStatus,
        default: AssignmentStatus.PENDING,
    }),
    (0, typeorm_1.Index)(['status']),
    (0, class_validator_1.IsEnum)(AssignmentStatus),
    __metadata("design:type", String)
], TicketAssignment.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment notes', required: false }),
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TicketAssignment.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Expected completion date for vendor assignments', required: false }),
    (0, typeorm_1.Column)({ name: 'expected_completion_date', type: 'timestamp', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDate)(),
    __metadata("design:type", Date)
], TicketAssignment.prototype, "expectedCompletionDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Vendor quoted price', required: false }),
    (0, typeorm_1.Column)({ name: 'quoted_price', type: 'decimal', precision: 10, scale: 2, nullable: true }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Number)
], TicketAssignment.prototype, "quotedPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment type', enum: ['TECHNICIAN', 'VENDOR'] }),
    (0, typeorm_1.Column)({
        name: 'assignment_type',
        type: 'enum',
        enum: ['TECHNICIAN', 'VENDOR'],
        default: 'TECHNICIAN',
    }),
    (0, class_validator_1.IsEnum)(['TECHNICIAN', 'VENDOR']),
    __metadata("design:type", String)
], TicketAssignment.prototype, "assignmentType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment creation timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    (0, typeorm_1.Index)(['createdAt']),
    __metadata("design:type", Date)
], TicketAssignment.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    (0, typeorm_1.Index)(['updatedAt']),
    __metadata("design:type", Date)
], TicketAssignment.prototype, "updatedAt", void 0);
exports.TicketAssignment = TicketAssignment = __decorate([
    (0, typeorm_1.Entity)('ticket_assignments'),
    (0, typeorm_1.Index)(['ticketId', 'status']),
    (0, typeorm_1.Index)(['technicianId', 'status']),
    (0, typeorm_1.Index)(['vendorId', 'status']),
    (0, typeorm_1.Index)(['supervisorId', 'createdAt'])
], TicketAssignment);
//# sourceMappingURL=assignment.entity.js.map