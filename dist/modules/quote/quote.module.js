"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const axios_1 = require("@nestjs/axios");
const config_1 = require("@nestjs/config");
const quote_service_1 = require("../../services/quote.service");
const quote_decision_service_1 = require("../../services/quote-decision.service");
const quote_expiration_service_1 = require("../../services/quote-expiration.service");
const quote_expiration_controller_1 = require("../../controllers/quote-expiration.controller");
const quote_entity_1 = require("../../entities/quote.entity");
const ticket_entity_1 = require("../../entities/ticket.entity");
const user_entity_1 = require("../../entities/user.entity");
let QuoteModule = class QuoteModule {
};
exports.QuoteModule = QuoteModule;
exports.QuoteModule = QuoteModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([quote_entity_1.Quote, ticket_entity_1.Ticket, user_entity_1.User]),
            axios_1.HttpModule,
            config_1.ConfigModule,
        ],
        providers: [quote_service_1.QuoteService, quote_decision_service_1.QuoteDecisionService, quote_expiration_service_1.QuoteExpirationService],
        controllers: [quote_expiration_controller_1.QuoteExpirationController],
        exports: [quote_service_1.QuoteService, quote_decision_service_1.QuoteDecisionService, quote_expiration_service_1.QuoteExpirationService],
    })
], QuoteModule);
//# sourceMappingURL=quote.module.js.map