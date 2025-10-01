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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DashboardService_1;
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const quote_entity_1 = require("../entities/quote.entity");
const invoice_entity_1 = require("../entities/invoice.entity");
const cache_manager_1 = require("cache-manager");
const cache_manager_2 = require("@nestjs/cache-manager");
const common_2 = require("@nestjs/common");
let DashboardService = DashboardService_1 = class DashboardService {
    constructor(ticketRepository, userRepository, quoteRepository, invoiceRepository, cacheManager) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.quoteRepository = quoteRepository;
        this.invoiceRepository = invoiceRepository;
        this.cacheManager = cacheManager;
        this.logger = new common_1.Logger(DashboardService_1.name);
    }
    async getFMCDashboard(fmcId, user) {
        this.logger.log(`Getting FMC dashboard for user ${user.id}, FMC ${fmcId}`);
        if (user.role !== user_entity_1.UserRole.FMC_HEAD) {
            throw new common_1.ForbiddenException('Access denied. FMC Head role required.');
        }
        const cacheKey = `fmc-dashboard-${fmcId}`;
        const cachedData = await this.cacheManager.get(cacheKey);
        if (cachedData) {
            this.logger.log(`Returning cached FMC dashboard data for FMC ${fmcId}`);
            return cachedData;
        }
        const uniqueProperties = await this.ticketRepository
            .createQueryBuilder('ticket')
            .select('DISTINCT ticket.propertyId, ticket.propertyName')
            .where('ticket.propertyId IS NOT NULL')
            .getRawMany();
        const propertyIds = uniqueProperties.map(p => p.propertyId);
        const portfolioMetrics = await this.calculatePortfolioMetrics(propertyIds, fmcId);
        const propertyMetrics = await this, Promise, all;
        (uniqueProperties.map(async (property) => {
            return this.calculatePropertyMetrics(property.propertyId, property.propertyName);
        }));
        const response = {
            portfolio: portfolioMetrics,
            properties: propertyMetrics,
        };
        await this.cacheManager.set(cacheKey, response, { ttl: 300 });
        return response;
    }
    async getPropertyDashboard(propertyId, user) {
        this.logger.log(`Getting property dashboard for property ${propertyId}, user ${user.id}`);
        if (user.role === user_entity_1.UserRole.FMC_HEAD) {
        }
        else if (user.role === user_entity_1.UserRole.BUILDING_OWNER) {
        }
        else {
            throw new common_1.ForbiddenException('Access denied. Invalid role for property dashboard.');
        }
        const cacheKey = `property-dashboard-${propertyId}`;
        const cachedData = await this.cacheManager.get(cacheKey);
        if (cachedData) {
            this.logger.log(`Returning cached property dashboard data for property ${propertyId}`);
            return cachedData;
        }
        const propertyInfo = await this.ticketRepository
            .createQueryBuilder('ticket')
            .select('ticket.propertyName, ticket.propertyId')
            .where('ticket.propertyId = :propertyId', { propertyId })
            .distinct()
            .getRawOne();
        if (!propertyInfo) {
            throw new common_1.NotFoundException(`Property ${propertyId} not found`);
        }
        const overview = await this.calculatePropertyOverview(propertyId);
        const recentActivity = await this.getRecentActivity(propertyId);
        const response = {
            property: {
                id: propertyId,
                name: propertyInfo.propertyName,
            },
            overview,
            recentActivity,
        };
        await this.cacheManager.set(cacheKey, response, { ttl: 300 });
        return response;
    }
    async calculatePortfolioMetrics(propertyIds, fmcId) {
        const [totalTickets, openTickets, completedTickets] = await Promise.all([
            this.ticketRepository.count({
                where: {
                    propertyId: (0, typeorm_2.In)(propertyIds),
                },
            }),
            this.ticketRepository.count({
                where: {
                    propertyId: (0, typeorm_2.In)(propertyIds),
                    status: (0, typeorm_2.In)([
                        ticket_entity_1.TicketStatus.NEW,
                        ticket_entity_1.TicketStatus.ASSIGNED,
                        ticket_entity_1.TicketStatus.IN_PROGRESS,
                        ticket_entity_1.TicketStatus.PENDING_QUOTE_APPROVAL,
                        ticket_entity_1.TicketStatus.QUOTE_APPROVED,
                    ]),
                },
            }),
            this.ticketRepository.count({
                where: {
                    propertyId: (0, typeorm_2.In)(propertyIds),
                    status: ticket_entity_1.TicketStatus.COMPLETED,
                },
            }),
        ]);
        const avgSatisfactionScore = 4.2;
        return {
            totalProperties: propertyIds.length,
            totalTickets,
            openTickets,
            completedTickets,
            avgSatisfactionScore,
        };
    }
    async calculatePropertyMetrics(propertyId, propertyName) {
        const [ticketCount, openTickets] = await Promise.all([
            this.ticketRepository.count({
                where: { propertyId },
            }),
            this.ticketRepository.count({
                where: {
                    propertyId,
                    status: (0, typeorm_2.In)([
                        ticket_entity_1.TicketStatus.NEW,
                        ticket_entity_1.TicketStatus.ASSIGNED,
                        ticket_entity_1.TicketStatus.IN_PROGRESS,
                        ticket_entity_1.TicketStatus.PENDING_QUOTE_APPROVAL,
                        ticket_entity_1.TicketStatus.QUOTE_APPROVED,
                    ]),
                },
            }),
        ]);
        const satisfactionScore = 4.1;
        return {
            id: propertyId,
            name: propertyName,
            ticketCount,
            openTickets,
            satisfactionScore,
        };
    }
    async calculatePropertyOverview(propertyId) {
        const [totalTickets, openTickets, completedTickets] = await Promise.all([
            this.ticketRepository.count({
                where: { propertyId },
            }),
            this.ticketRepository.count({
                where: {
                    propertyId,
                    status: (0, typeorm_2.In)([
                        ticket_entity_1.TicketStatus.NEW,
                        ticket_entity_1.TicketStatus.ASSIGNED,
                        ticket_entity_1.TicketStatus.IN_PROGRESS,
                        ticket_entity_1.TicketStatus.PENDING_QUOTE_APPROVAL,
                        ticket_entity_1.TicketStatus.QUOTE_APPROVED,
                    ]),
                },
            }),
            this.ticketRepository.count({
                where: {
                    propertyId,
                    status: ticket_entity_1.TicketStatus.COMPLETED,
                },
            }),
        ]);
        const avgSatisfactionScore = 4.3;
        return {
            totalTickets,
            openTickets,
            completedTickets,
            avgSatisfactionScore,
        };
    }
    async getRecentActivity(propertyId) {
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
    async clearDashboardCache(fmcId, propertyId) {
        if (fmcId) {
            await this.cacheManager.del(`fmc-dashboard-${fmcId}`);
            this.logger.log(`Cleared FMC dashboard cache for FMC ${fmcId}`);
        }
        if (propertyId) {
            await this.cacheManager.del(`property-dashboard-${propertyId}`);
            this.logger.log(`Cleared property dashboard cache for property ${propertyId}`);
        }
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = DashboardService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(quote_entity_1.Quote)),
    __param(3, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __param(4, (0, common_2.Inject)(cache_manager_2.CACHE_MANAGER)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository, typeof (_a = typeof cache_manager_1.Cache !== "undefined" && cache_manager_1.Cache) === "function" ? _a : Object])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map