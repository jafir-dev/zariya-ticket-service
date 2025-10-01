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
exports.UserAuditLog = exports.AuthEventType = void 0;
const typeorm_1 = require("typeorm");
const user_entity_1 = require("./user.entity");
var AuthEventType;
(function (AuthEventType) {
    AuthEventType["LOGIN_SUCCESS"] = "LOGIN_SUCCESS";
    AuthEventType["LOGIN_FAILED"] = "LOGIN_FAILED";
    AuthEventType["LOGOUT"] = "LOGOUT";
    AuthEventType["REGISTER_SUCCESS"] = "REGISTER_SUCCESS";
    AuthEventType["REGISTER_FAILED"] = "REGISTER_FAILED";
    AuthEventType["PASSWORD_RESET_REQUEST"] = "PASSWORD_RESET_REQUEST";
    AuthEventType["PASSWORD_RESET_SUCCESS"] = "PASSWORD_RESET_SUCCESS";
    AuthEventType["PASSWORD_RESET_FAILED"] = "PASSWORD_RESET_FAILED";
    AuthEventType["EMAIL_VERIFICATION_SUCCESS"] = "EMAIL_VERIFICATION_SUCCESS";
    AuthEventType["EMAIL_VERIFICATION_FAILED"] = "EMAIL_VERIFICATION_FAILED";
    AuthEventType["TOKEN_REFRESH"] = "TOKEN_REFRESH";
    AuthEventType["TOKEN_REFRESH_FAILED"] = "TOKEN_REFRESH_FAILED";
    AuthEventType["ACCOUNT_LOCKED"] = "ACCOUNT_LOCKED";
    AuthEventType["ACCOUNT_UNLOCKED"] = "ACCOUNT_UNLOCKED";
    AuthEventType["PROFILE_UPDATE"] = "PROFILE_UPDATE";
    AuthEventType["ROLE_CHANGE"] = "ROLE_CHANGE";
})(AuthEventType || (exports.AuthEventType = AuthEventType = {}));
let UserAuditLog = class UserAuditLog {
};
exports.UserAuditLog = UserAuditLog;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], UserAuditLog.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'user_id' }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: AuthEventType,
    }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "action", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'entity_type' }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "entityType", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'entity_id' }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "entityId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], UserAuditLog.prototype, "oldData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], UserAuditLog.prototype, "newData", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ip_address', nullable: true }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "ipAddress", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'user_agent', type: 'text', nullable: true }),
    __metadata("design:type", String)
], UserAuditLog.prototype, "userAgent", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], UserAuditLog.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], UserAuditLog.prototype, "user", void 0);
exports.UserAuditLog = UserAuditLog = __decorate([
    (0, typeorm_1.Entity)('user_audit_logs')
], UserAuditLog);
//# sourceMappingURL=user-audit-log.entity.js.map