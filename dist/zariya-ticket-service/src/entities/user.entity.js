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
exports.User = exports.UserRole = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const ticket_entity_1 = require("./ticket.entity");
const assignment_entity_1 = require("./assignment.entity");
const material_request_entity_1 = require("./material-request.entity");
const invoice_entity_1 = require("./invoice.entity");
var UserRole;
(function (UserRole) {
    UserRole["TENANT"] = "TENANT";
    UserRole["BUILDING_OWNER"] = "BUILDING_OWNER";
    UserRole["FMC_HEAD"] = "FMC_HEAD";
    UserRole["SUPERVISOR"] = "SUPERVISOR";
    UserRole["TECHNICIAN"] = "TECHNICIAN";
    UserRole["PROCUREMENT"] = "PROCUREMENT";
    UserRole["VENDOR"] = "VENDOR";
    UserRole["ADMIN"] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
let User = class User {
    get fullName() {
        return `${this.firstName} ${this.lastName}`.trim();
    }
};
exports.User = User;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User unique identifier' }),
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], User.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User email address' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, unique: true }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User first name' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], User.prototype, "firstName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'User last name' }),
    (0, typeorm_1.Column)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], User.prototype, "lastName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: UserRole, description: 'User role' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: UserRole,
        default: UserRole.TENANT,
    }),
    __metadata("design:type", String)
], User.prototype, "role", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Account creation timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], User.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    (0, typeorm_1.UpdateDateColumn)({ name: 'updated_at' }),
    __metadata("design:type", Date)
], User.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ticket_entity_1.Ticket, (ticket) => ticket.creator),
    __metadata("design:type", Array)
], User.prototype, "createdTickets", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ticket_entity_1.Ticket, (ticket) => ticket.assignee),
    __metadata("design:type", Array)
], User.prototype, "assignedTickets", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ticket_entity_1.Ticket, (ticket) => ticket.supervisor),
    __metadata("design:type", Array)
], User.prototype, "supervisedTickets", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => assignment_entity_1.TicketAssignment, (assignment) => assignment.supervisor),
    __metadata("design:type", Array)
], User.prototype, "supervisorAssignments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => assignment_entity_1.TicketAssignment, (assignment) => assignment.technician),
    __metadata("design:type", Array)
], User.prototype, "technicianAssignments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => assignment_entity_1.TicketAssignment, (assignment) => assignment.vendor),
    __metadata("design:type", Array)
], User.prototype, "vendorAssignments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => material_request_entity_1.MaterialRequest, (request) => request.requester),
    __metadata("design:type", Array)
], User.prototype, "materialRequests", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => invoice_entity_1.Invoice, (invoice) => invoice.tenant),
    __metadata("design:type", Array)
], User.prototype, "invoicesAsTenant", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => invoice_entity_1.Invoice, (invoice) => invoice.supervisor),
    __metadata("design:type", Array)
], User.prototype, "invoicesAsSupervisor", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'vendor_profile_id' }),
    __metadata("design:type", User)
], User.prototype, "vendorProfile", void 0);
exports.User = User = __decorate([
    (0, typeorm_1.Entity)('users')
], User);
//# sourceMappingURL=user.entity.js.map