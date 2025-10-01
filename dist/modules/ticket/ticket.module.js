"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const mailer_1 = require("@nestjs-modules/mailer");
const handlebars_adapter_1 = require("@nestjs-modules/mailer/dist/adapters/handlebars.adapter");
const event_emitter_1 = require("@nestjs/event-emitter");
const quote_module_1 = require("../quote/quote.module");
const supervisor_guard_1 = require("../../guards/supervisor.guard");
const technician_guard_1 = require("../../guards/technician.guard");
const ticket_controller_1 = require("../../controllers/ticket.controller");
const ticket_service_1 = require("../../services/ticket.service");
const otp_service_1 = require("../../services/otp.service");
const material_request_service_1 = require("../../services/material-request.service");
const notification_service_1 = require("../../services/notification.service");
const ticket_entity_1 = require("../../entities/ticket.entity");
const media_file_entity_1 = require("../../entities/media-file.entity");
const user_entity_1 = require("../../entities/user.entity");
const assignment_entity_1 = require("../../entities/assignment.entity");
const quote_entity_1 = require("../../entities/quote.entity");
const material_request_entity_1 = require("../../entities/material-request.entity");
let TicketModule = class TicketModule {
};
exports.TicketModule = TicketModule;
exports.TicketModule = TicketModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([ticket_entity_1.Ticket, media_file_entity_1.MediaFile, user_entity_1.User, assignment_entity_1.TicketAssignment, quote_entity_1.Quote, material_request_entity_1.MaterialRequest]),
            config_1.ConfigModule,
            quote_module_1.QuoteModule,
            event_emitter_1.EventEmitterModule.forRoot(),
            mailer_1.MailerModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: async (configService) => ({
                    transport: {
                        host: configService.get('SMTP_HOST'),
                        port: configService.get('SMTP_PORT', 587),
                        secure: configService.get('SMTP_SECURE', false),
                        auth: {
                            user: configService.get('SMTP_USER'),
                            pass: configService.get('SMTP_PASS'),
                        },
                    },
                    defaults: {
                        from: `"Zariya Facility Management" <${configService.get('SMTP_FROM')}>`,
                    },
                    template: {
                        dir: __dirname + '/../../templates',
                        adapter: new handlebars_adapter_1.HandlebarsAdapter(),
                        options: {
                            strict: true,
                        },
                    },
                }),
                inject: [config_1.ConfigService],
            }),
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                useFactory: async (configService) => ({
                    secret: configService.get('JWT_SECRET'),
                    signOptions: {
                        expiresIn: configService.get('JWT_EXPIRES_IN', '1d'),
                    },
                }),
                inject: [config_1.ConfigService],
            }),
        ],
        controllers: [ticket_controller_1.TicketController],
        providers: [ticket_service_1.TicketService, otp_service_1.OtpService, material_request_service_1.MaterialRequestService, notification_service_1.NotificationService, supervisor_guard_1.SupervisorGuard, technician_guard_1.TechnicianGuard],
        exports: [ticket_service_1.TicketService, otp_service_1.OtpService, material_request_service_1.MaterialRequestService],
    })
], TicketModule);
//# sourceMappingURL=ticket.module.js.map