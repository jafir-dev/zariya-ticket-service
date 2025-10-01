import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Ticket, TicketStatus } from '../entities/ticket.entity';
import { User, UserRole } from '../entities/user.entity';
import { Quote } from '../entities/quote.entity';
import { Invoice } from '../entities/invoice.entity';
// import { Cache } from 'cache-manager'; // TODO: Install cache-manager
// import { CACHE_MANAGER } from '@nestjs/cache-manager'; // TODO: Install @nestjs/cache-manager
import { Inject } from '@nestjs/common';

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

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Quote)
    private readonly quoteRepository: Repository<Quote>,
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    // @Inject(CACHE_MANAGER) // TODO: Install @nestjs/cache-manager
    // private readonly cacheManager: Cache, // TODO: Install cache-manager
  ) {}

  async getFMCDashboard(fmcId: string, user: User): Promise<FMCDashboardResponse> {
    this.logger.log(`Getting FMC dashboard for user ${user.id}, FMC ${fmcId}`);

    // Check if user has FMC_HEAD role
    if (user.role !== UserRole.FMC_HEAD) {
      throw new ForbiddenException('Access denied. FMC Head role required.');
    }

    // TODO: Re-enable caching when cache-manager is installed
    // Try to get from cache first
    // const cacheKey = `fmc-dashboard-${fmcId}`;
    // const cachedData = await this.cacheManager.get<FMCDashboardResponse>(cacheKey);
    // if (cachedData) {
    //   this.logger.log(`Returning cached FMC dashboard data for FMC ${fmcId}`);
    //   return cachedData;
    // }

    // Get all properties for this FMC (simplified - in real implementation this would query properties table)
    const uniqueProperties = await this.ticketRepository
      .createQueryBuilder('ticket')
      .select('DISTINCT ticket.propertyId, ticket.propertyName')
      .where('ticket.propertyId IS NOT NULL')
      .getRawMany();

    const propertyIds = uniqueProperties.map(p => p.propertyId);

    // Get portfolio metrics
    const portfolioMetrics = await this.calculatePortfolioMetrics(propertyIds, fmcId);

    // Get individual property metrics
    const propertyMetrics = await Promise.all(
      uniqueProperties.map(async (property) => {
        return this.calculatePropertyMetrics(property.propertyId, property.propertyName);
      })
    );

    const response: FMCDashboardResponse = {
      portfolio: portfolioMetrics,
      properties: propertyMetrics,
    };

    // Cache for 5 minutes (300 seconds)
    // await this.cacheManager.set(cacheKey, response, { ttl: 300 }); // TODO: Re-enable caching

    return response;
  }

  async getPropertyDashboard(propertyId: string, user: User): Promise<PropertyDashboardResponse> {
    this.logger.log(`Getting property dashboard for property ${propertyId}, user ${user.id}`);

    // Check permissions
    if (user.role === UserRole.FMC_HEAD) {
      // FMC Head can access all properties
      // Additional check could be added here to verify property belongs to FMC
    } else if (user.role === UserRole.BUILDING_OWNER) {
      // Building Owner can only access their assigned properties
      // In real implementation, this would check property ownership
    } else {
      throw new ForbiddenException('Access denied. Invalid role for property dashboard.');
    }

    // TODO: Re-enable caching when cache-manager is installed
    // Try to get from cache first
    // const cacheKey = `property-dashboard-${propertyId}`;
    // const cachedData = await this.cacheManager.get<PropertyDashboardResponse>(cacheKey);
    // if (cachedData) {
    //   this.logger.log(`Returning cached property dashboard data for property ${propertyId}`);
    //   return cachedData;
    // }

    // Get property info
    const propertyInfo = await this.ticketRepository
      .createQueryBuilder('ticket')
      .select('ticket.propertyName, ticket.propertyId')
      .where('ticket.propertyId = :propertyId', { propertyId })
      .distinct()
      .getRawOne();

    if (!propertyInfo) {
      throw new NotFoundException(`Property ${propertyId} not found`);
    }

    // Get property overview metrics
    const overview = await this.calculatePropertyOverview(propertyId);

    // Get recent activity
    const recentActivity = await this.getRecentActivity(propertyId);

    const response: PropertyDashboardResponse = {
      property: {
        id: propertyId,
        name: propertyInfo.propertyName,
      },
      overview,
      recentActivity,
    };

    // Cache for 5 minutes (300 seconds)
    // await this.cacheManager.set(cacheKey, response, { ttl: 300 }); // TODO: Re-enable caching

    return response;
  }

  private async calculatePortfolioMetrics(propertyIds: string[], fmcId: string): Promise<PortfolioMetrics> {
    const [totalTickets, openTickets, completedTickets] = await Promise.all([
      this.ticketRepository.count({
        where: {
          propertyId: In(propertyIds),
        },
      }),
      this.ticketRepository.count({
        where: {
          propertyId: In(propertyIds),
          status: In([
            TicketStatus.NEW,
            TicketStatus.ASSIGNED,
            TicketStatus.IN_PROGRESS,
            TicketStatus.PENDING_QUOTE_APPROVAL,
            TicketStatus.QUOTE_APPROVED,
          ]),
        },
      }),
      this.ticketRepository.count({
        where: {
          propertyId: In(propertyIds),
          status: TicketStatus.COMPLETED,
        },
      }),
    ]);

    // Calculate average satisfaction score (simplified - in real implementation this would come from satisfaction surveys)
    const avgSatisfactionScore = 4.2; // Placeholder value

    return {
      totalProperties: propertyIds.length,
      totalTickets,
      openTickets,
      completedTickets,
      avgSatisfactionScore,
    };
  }

  private async calculatePropertyMetrics(propertyId: string, propertyName: string): Promise<PropertyMetrics> {
    const [ticketCount, openTickets] = await Promise.all([
      this.ticketRepository.count({
        where: { propertyId },
      }),
      this.ticketRepository.count({
        where: {
          propertyId,
          status: In([
            TicketStatus.NEW,
            TicketStatus.ASSIGNED,
            TicketStatus.IN_PROGRESS,
            TicketStatus.PENDING_QUOTE_APPROVAL,
            TicketStatus.QUOTE_APPROVED,
          ]),
        },
      }),
    ]);

    // Calculate satisfaction score (simplified)
    const satisfactionScore = 4.1; // Placeholder value

    return {
      id: propertyId,
      name: propertyName,
      ticketCount,
      openTickets,
      satisfactionScore,
    };
  }

  private async calculatePropertyOverview(propertyId: string) {
    const [totalTickets, openTickets, completedTickets] = await Promise.all([
      this.ticketRepository.count({
        where: { propertyId },
      }),
      this.ticketRepository.count({
        where: {
          propertyId,
          status: In([
            TicketStatus.NEW,
            TicketStatus.ASSIGNED,
            TicketStatus.IN_PROGRESS,
            TicketStatus.PENDING_QUOTE_APPROVAL,
            TicketStatus.QUOTE_APPROVED,
          ]),
        },
      }),
      this.ticketRepository.count({
        where: {
          propertyId,
          status: TicketStatus.COMPLETED,
        },
      }),
    ]);

    // Calculate average satisfaction score
    const avgSatisfactionScore = 4.3; // Placeholder value

    return {
      totalTickets,
      openTickets,
      completedTickets,
      avgSatisfactionScore,
    };
  }

  private async getRecentActivity(propertyId: string) {
    const recentTickets = await this.ticketRepository.find({
      where: { propertyId },
      order: { updatedAt: 'DESC' },
      take: 10,
      select: ['id', 'title', 'status', 'updatedAt'],
    });

    return recentTickets.map(ticket => ({
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      updatedAt: ticket.updatedAt.toISOString(),
    }));
  }

  async clearDashboardCache(fmcId?: string, propertyId?: string): Promise<void> {
    // TODO: Re-enable caching when cache-manager is installed
    // if (fmcId) {
    //   await this.cacheManager.del(`fmc-dashboard-${fmcId}`);
    //   this.logger.log(`Cleared FMC dashboard cache for FMC ${fmcId}`);
    // }

    // if (propertyId) {
    //   await this.cacheManager.del(`property-dashboard-${propertyId}`);
    //   this.logger.log(`Cleared property dashboard cache for property ${propertyId}`);
    // }
  }
}