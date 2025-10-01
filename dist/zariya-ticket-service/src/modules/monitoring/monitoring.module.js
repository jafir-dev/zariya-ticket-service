"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonitoringModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const schedule_1 = require("@nestjs/schedule");
const assignment_entity_1 = require("../../entities/assignment.entity");
const vendor_profile_entity_1 = require("../../entities/vendor-profile.entity");
const vendor_metrics_service_1 = require("../../monitoring/vendor-metrics.service");
const vendor_alert_service_1 = require("../../monitoring/vendor-alert.service");
const vendor_performance_tracker_service_1 = require("../../monitoring/vendor-performance-tracker.service");
const vendor_monitoring_controller_1 = require("../../controllers/vendor-monitoring.controller");
let MonitoringModule = class MonitoringModule {
};
exports.MonitoringModule = MonitoringModule;
exports.MonitoringModule = MonitoringModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([assignment_entity_1.TicketAssignment, vendor_profile_entity_1.VendorProfile]),
            schedule_1.ScheduleModule.forRoot(),
        ],
        controllers: [vendor_monitoring_controller_1.VendorMonitoringController],
        providers: [
            vendor_metrics_service_1.VendorMetricsService,
            vendor_alert_service_1.VendorAlertService,
            vendor_performance_tracker_service_1.VendorPerformanceTrackerService,
        ],
        exports: [
            vendor_metrics_service_1.VendorMetricsService,
            vendor_alert_service_1.VendorAlertService,
            vendor_performance_tracker_service_1.VendorPerformanceTrackerService,
        ],
    })
], MonitoringModule);
//# sourceMappingURL=monitoring.module.js.map