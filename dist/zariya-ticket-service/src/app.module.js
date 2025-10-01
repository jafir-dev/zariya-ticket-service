"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const schedule_1 = require("@nestjs/schedule");
const throttler_1 = require("@nestjs/throttler");
const ticket_module_1 = require("./modules/ticket/ticket.module");
const assignment_module_1 = require("./modules/assignment/assignment.module");
const health_module_1 = require("./modules/health/health.module");
const quote_module_1 = require("./modules/quote/quote.module");
const procurement_module_1 = require("./modules/procurement/procurement.module");
const invoice_module_1 = require("./modules/invoice.module");
const dashboard_module_1 = require("./modules/dashboard/dashboard.module");
const monitoring_module_1 = require("./modules/monitoring/monitoring.module");
const vendor_module_1 = require("./modules/vendor/vendor.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ['.env.local', '.env'],
            }),
            throttler_1.ThrottlerModule.forRootAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (configService) => ({
                    ttl: parseInt(configService.get('RATE_LIMIT_WINDOW', '60000')),
                    limit: parseInt(configService.get('RATE_LIMIT_MAX_REQUESTS', '100')),
                }),
            }),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (configService) => ({
                    type: 'mysql',
                    host: configService.get('DB_HOST', 'localhost'),
                    port: parseInt(configService.get('DB_PORT', '3306')),
                    username: configService.get('DB_USER', 'root'),
                    password: configService.get('DB_PASSWORD', ''),
                    database: configService.get('DB_NAME', 'zariya_tickets'),
                    entities: [__dirname + '/**/*.entity{.ts,.js}'],
                    migrations: [__dirname + '/migrations/*{.ts,.js}'],
                    migrationsTableName: 'migrations',
                    synchronize: false,
                    logging: process.env.NODE_ENV === 'development',
                }),
            }),
            schedule_1.ScheduleModule.forRoot(),
            ticket_module_1.TicketModule,
            assignment_module_1.AssignmentModule,
            health_module_1.HealthModule,
            quote_module_1.QuoteModule,
            procurement_module_1.ProcurementModule,
            invoice_module_1.InvoiceModule,
            dashboard_module_1.DashboardModule,
            monitoring_module_1.MonitoringModule,
            vendor_module_1.VendorModule,
        ],
        controllers: [],
        providers: [],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map