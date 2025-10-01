"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcurementModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const material_request_entity_1 = require("../../entities/material-request.entity");
const user_entity_1 = require("../../entities/user.entity");
const ticket_entity_1 = require("../../entities/ticket.entity");
const material_request_service_1 = require("../../services/material-request.service");
const notification_service_1 = require("../../services/notification.service");
const procurement_controller_1 = require("../../controllers/procurement.controller");
let ProcurementModule = class ProcurementModule {
};
exports.ProcurementModule = ProcurementModule;
exports.ProcurementModule = ProcurementModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([material_request_entity_1.MaterialRequest, user_entity_1.User, ticket_entity_1.Ticket]),
        ],
        controllers: [procurement_controller_1.ProcurementController],
        providers: [material_request_service_1.MaterialRequestService, notification_service_1.NotificationService],
        exports: [material_request_service_1.MaterialRequestService],
    })
], ProcurementModule);
//# sourceMappingURL=procurement.module.js.map