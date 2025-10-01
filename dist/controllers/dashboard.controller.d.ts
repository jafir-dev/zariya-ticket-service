import { DashboardService, FMCDashboardResponse, PropertyDashboardResponse } from '../services/dashboard.service';
export declare class DashboardController {
    private readonly dashboardService;
    private readonly logger;
    constructor(dashboardService: DashboardService);
    getFMCDashboard(req: any, fmcId?: string, startDate?: string, endDate?: string): Promise<FMCDashboardResponse>;
    getPropertyDashboard(propertyId: string, req: any, startDate?: string, endDate?: string): Promise<PropertyDashboardResponse>;
    refreshFMCDashboard(req: any, fmcId?: string): Promise<{
        message: string;
        fmcId: string;
    }>;
    refreshPropertyDashboard(propertyId: string, req: any): Promise<{
        message: string;
        propertyId: string;
    }>;
}
