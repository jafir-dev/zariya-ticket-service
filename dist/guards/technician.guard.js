"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TechnicianGuard = void 0;
const common_1 = require("@nestjs/common");
const user_entity_1 = require("../entities/user.entity");
let TechnicianGuard = class TechnicianGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.HttpException('User not authenticated', common_1.HttpStatus.UNAUTHORIZED);
        }
        if (user.role !== user_entity_1.UserRole.TECHNICIAN) {
            throw new common_1.HttpException('Access denied. Technician role required.', common_1.HttpStatus.FORBIDDEN);
        }
        return true;
    }
};
exports.TechnicianGuard = TechnicianGuard;
exports.TechnicianGuard = TechnicianGuard = __decorate([
    (0, common_1.Injectable)()
], TechnicianGuard);
//# sourceMappingURL=technician.guard.js.map