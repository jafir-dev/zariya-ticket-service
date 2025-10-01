"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const invoice_service_1 = require("../services/invoice.service");
const pdf_generation_service_1 = require("../services/pdf-generation.service");
const invoice_retry_service_1 = require("../services/invoice-retry.service");
const invoice_monitoring_service_1 = require("../services/invoice-monitoring.service");
const invoice_controller_1 = require("../controllers/invoice.controller");
const tenant_preference_controller_1 = require("../controllers/tenant-preference.controller");
const invoice_entity_1 = require("../entities/invoice.entity");
const receipt_entity_1 = require("../entities/receipt.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const quote_entity_1 = require("../entities/quote.entity");
const user_entity_1 = require("../../zariya-user-service/src/entities/user.entity");
const tenant_preference_entity_1 = require("../entities/tenant-preference.entity");
const ticket_completion_listener_1 = require("../services/ticket-completion.listener");
const tenant_preference_service_1 = require("../services/tenant-preference.service");
const enhanced_notification_service_1 = require("../services/enhanced-notification.service");
const notification_module_1 = require("./notification.module");
const event_emitter_1 = require("@nestjs/event-emitter");
const common_2 = require("@nestjs/common");
let InvoiceModule = class InvoiceModule {
};
exports.InvoiceModule = InvoiceModule;
exports.InvoiceModule = InvoiceModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([invoice_entity_1.Invoice, receipt_entity_1.Receipt, ticket_entity_1.Ticket, quote_entity_1.Quote, user_entity_1.User, tenant_preference_entity_1.TenantPreference]),
            (0, common_2.forwardRef)(() => notification_module_1.NotificationModule),
            event_emitter_1.EventEmitterModule.forRoot(),
        ],
        controllers: [invoice_controller_1.InvoiceController, tenant_preference_controller_1.TenantPreferenceController],
        providers: [invoice_service_1.InvoiceService, pdf_generation_service_1.PdfGenerationService, invoice_monitoring_service_1.InvoiceMonitoringService, ticket_completion_listener_1.TicketCompletionListener, invoice_retry_service_1.InvoiceRetryService, tenant_preference_service_1.TenantPreferenceService, enhanced_notification_service_1.EnhancedNotificationService],
        exports: [invoice_service_1.InvoiceService, pdf_generation_service_1.PdfGenerationService],
    })
], InvoiceModule);
//# sourceMappingURL=invoice.module.js.map