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
exports.TechnicianListResponse = exports.TechnicianResponse = exports.AssignTechnicianResponse = exports.AssignTechnicianRequest = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class AssignTechnicianRequest {
}
exports.AssignTechnicianRequest = AssignTechnicianRequest;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of the technician to assign' }),
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignTechnicianRequest.prototype, "technicianId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment notes', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignTechnicianRequest.prototype, "notes", void 0);
class AssignTechnicianResponse {
}
exports.AssignTechnicianResponse = AssignTechnicianResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Success status' }),
    __metadata("design:type", Boolean)
], AssignTechnicianResponse.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignTechnicianResponse.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assigned technician ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AssignTechnicianResponse.prototype, "technicianId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignTechnicianResponse.prototype, "technicianName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment timestamp' }),
    __metadata("design:type", Date)
], AssignTechnicianResponse.prototype, "assignedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'New ticket status' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignTechnicianResponse.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Assignment notes', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AssignTechnicianResponse.prototype, "notes", void 0);
class TechnicianResponse {
}
exports.TechnicianResponse = TechnicianResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician ID' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TechnicianResponse.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician first name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TechnicianResponse.prototype, "firstName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician last name' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TechnicianResponse.prototype, "lastName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician email' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TechnicianResponse.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of active assignments' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Number)
], TechnicianResponse.prototype, "activeAssignments", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Technician availability status' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TechnicianResponse.prototype, "availability", void 0);
class TechnicianListResponse {
}
exports.TechnicianListResponse = TechnicianListResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of available technicians' }),
    __metadata("design:type", Array)
], TechnicianListResponse.prototype, "technicians", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total count of technicians' }),
    __metadata("design:type", Number)
], TechnicianListResponse.prototype, "total", void 0);
//# sourceMappingURL=assign-technician.dto.js.map