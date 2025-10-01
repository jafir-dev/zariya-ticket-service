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
exports.RefreshResponse = exports.FMCQueryDto = exports.DashboardQueryDto = exports.PropertyDashboardResponse = exports.FMCDashboardResponse = exports.PropertyOverview = exports.PropertyInfo = exports.RecentActivity = exports.PropertyMetrics = exports.PortfolioMetrics = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class PortfolioMetrics {
}
exports.PortfolioMetrics = PortfolioMetrics;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of properties' }),
    __metadata("design:type", Number)
], PortfolioMetrics.prototype, "totalProperties", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of tickets across all properties' }),
    __metadata("design:type", Number)
], PortfolioMetrics.prototype, "totalTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of currently open tickets' }),
    __metadata("design:type", Number)
], PortfolioMetrics.prototype, "openTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of completed tickets' }),
    __metadata("design:type", Number)
], PortfolioMetrics.prototype, "completedTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Average satisfaction score (1-5)' }),
    __metadata("design:type", Number)
], PortfolioMetrics.prototype, "avgSatisfactionScore", void 0);
class PropertyMetrics {
}
exports.PropertyMetrics = PropertyMetrics;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property unique identifier' }),
    __metadata("design:type", String)
], PropertyMetrics.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    __metadata("design:type", String)
], PropertyMetrics.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of tickets for this property' }),
    __metadata("design:type", Number)
], PropertyMetrics.prototype, "ticketCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of open tickets for this property' }),
    __metadata("design:type", Number)
], PropertyMetrics.prototype, "openTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Satisfaction score for this property (1-5)' }),
    __metadata("design:type", Number)
], PropertyMetrics.prototype, "satisfactionScore", void 0);
class RecentActivity {
}
exports.RecentActivity = RecentActivity;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket unique identifier' }),
    __metadata("design:type", String)
], RecentActivity.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket title' }),
    __metadata("design:type", String)
], RecentActivity.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Ticket status' }),
    __metadata("design:type", String)
], RecentActivity.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Last update timestamp' }),
    __metadata("design:type", String)
], RecentActivity.prototype, "updatedAt", void 0);
class PropertyInfo {
}
exports.PropertyInfo = PropertyInfo;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property unique identifier' }),
    __metadata("design:type", String)
], PropertyInfo.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property name' }),
    __metadata("design:type", String)
], PropertyInfo.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property address', required: false }),
    __metadata("design:type", String)
], PropertyInfo.prototype, "address", void 0);
class PropertyOverview {
}
exports.PropertyOverview = PropertyOverview;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Total number of tickets for this property' }),
    __metadata("design:type", Number)
], PropertyOverview.prototype, "totalTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of open tickets for this property' }),
    __metadata("design:type", Number)
], PropertyOverview.prototype, "openTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Number of completed tickets for this property' }),
    __metadata("design:type", Number)
], PropertyOverview.prototype, "completedTickets", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Average satisfaction score (1-5)' }),
    __metadata("design:type", Number)
], PropertyOverview.prototype, "avgSatisfactionScore", void 0);
class FMCDashboardResponse {
}
exports.FMCDashboardResponse = FMCDashboardResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Portfolio-level metrics' }),
    __metadata("design:type", PortfolioMetrics)
], FMCDashboardResponse.prototype, "portfolio", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Array of property-specific metrics' }),
    __metadata("design:type", Array)
], FMCDashboardResponse.prototype, "properties", void 0);
class PropertyDashboardResponse {
}
exports.PropertyDashboardResponse = PropertyDashboardResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property information' }),
    __metadata("design:type", PropertyInfo)
], PropertyDashboardResponse.prototype, "property", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Property overview metrics' }),
    __metadata("design:type", PropertyOverview)
], PropertyDashboardResponse.prototype, "overview", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Recent ticket activity' }),
    __metadata("design:type", Array)
], PropertyDashboardResponse.prototype, "recentActivity", void 0);
class DashboardQueryDto {
}
exports.DashboardQueryDto = DashboardQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Start date for filtering (YYYY-MM-DD)', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], DashboardQueryDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'End date for filtering (YYYY-MM-DD)', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], DashboardQueryDto.prototype, "endDate", void 0);
class FMCQueryDto extends DashboardQueryDto {
}
exports.FMCQueryDto = FMCQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'FMC ID', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], FMCQueryDto.prototype, "fmcId", void 0);
class RefreshResponse {
}
exports.RefreshResponse = RefreshResponse;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Success message' }),
    __metadata("design:type", String)
], RefreshResponse.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'FMC or Property ID that was refreshed' }),
    __metadata("design:type", String)
], RefreshResponse.prototype, "id", void 0);
//# sourceMappingURL=dashboard.dto.js.map