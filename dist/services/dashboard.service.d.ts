import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { Quote } from '../entities/quote.entity';
import { Invoice } from '../entities/invoice.entity';
import { Cache } from 'cache-manager';
export interface PortfolioMetrics {
    totalProperties: number;
    totalTickets: number;
    openTickets: number;
    completedTickets: number;
    avgSatisfactionScore: number;
}
export interface PropertyMetrics {
    id: string;
    name: string;
    ticketCount: number;
    openTickets: number;
    satisfactionScore: number;
}
export interface FMCDashboardResponse {
    portfolio: PortfolioMetrics;
    properties: PropertyMetrics[];
}
export interface PropertyDashboardResponse {
    property: {
        id: string;
        name: string;
        address?: string;
    };
    overview: {
        totalTickets: number;
        openTickets: number;
        completedTickets: number;
        avgSatisfactionScore: number;
    };
    recentActivity: Array<{
        id: string;
        title: string;
        status: string;
        updatedAt: string;
    }>;
}
export declare class DashboardService {
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly quoteRepository;
    private readonly invoiceRepository;
    private readonly cacheManager;
    private readonly logger;
    constructor(ticketRepository: Repository<Ticket>, userRepository: Repository<User>, quoteRepository: Repository<Quote>, invoiceRepository: Repository<Invoice>, cacheManager: Cache);
    getFMCDashboard(fmcId: string, user: User): Promise<FMCDashboardResponse>;
    getPropertyDashboard(propertyId: string, user: User): Promise<PropertyDashboardResponse>;
    private calculatePortfolioMetrics;
    private calculatePropertyMetrics;
    private calculatePropertyOverview;
    private getRecentActivity;
    clearDashboardCache(fmcId?: string, propertyId?: string): Promise<void>;
}
