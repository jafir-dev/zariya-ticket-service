export declare class PortfolioMetrics {
    totalProperties: number;
    totalTickets: number;
    openTickets: number;
    completedTickets: number;
    avgSatisfactionScore: number;
}
export declare class PropertyMetrics {
    id: string;
    name: string;
    ticketCount: number;
    openTickets: number;
    satisfactionScore: number;
}
export declare class RecentActivity {
    id: string;
    title: string;
    status: string;
    updatedAt: string;
}
export declare class PropertyInfo {
    id: string;
    name: string;
    address?: string;
}
export declare class PropertyOverview {
    totalTickets: number;
    openTickets: number;
    completedTickets: number;
    avgSatisfactionScore: number;
}
export declare class FMCDashboardResponse {
    portfolio: PortfolioMetrics;
    properties: PropertyMetrics[];
}
export declare class PropertyDashboardResponse {
    property: PropertyInfo;
    overview: PropertyOverview;
    recentActivity: RecentActivity[];
}
export declare class DashboardQueryDto {
    startDate?: string;
    endDate?: string;
}
export declare class FMCQueryDto extends DashboardQueryDto {
    fmcId?: string;
}
export declare class RefreshResponse {
    message: string;
    id: string;
}
