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
var QuoteExpirationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteExpirationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const quote_entity_1 = require("../entities/quote.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const quote_entity_2 = require("../entities/quote.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const axios_1 = require("@nestjs/axios");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
let QuoteExpirationService = QuoteExpirationService_1 = class QuoteExpirationService {
    constructor(quoteRepository, ticketRepository, userRepository, httpService, configService) {
        this.quoteRepository = quoteRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.httpService = httpService;
        this.configService = configService;
        this.logger = new common_1.Logger(QuoteExpirationService_1.name);
    }
    async handleQuoteExpiration() {
        this.logger.log('Starting quote expiration check...');
        try {
            const expiredQuotes = await this.findExpiredQuotes();
            if (expiredQuotes.length === 0) {
                this.logger.log('No expired quotes found');
                return;
            }
            this.logger.log(`Found ${expiredQuotes.length} expired quotes, processing...`);
            for (const quote of expiredQuotes) {
                await this.processExpiredQuote(quote);
            }
            this.logger.log(`Successfully processed ${expiredQuotes.length} expired quotes`);
        }
        catch (error) {
            this.logger.error('Error during quote expiration check:', error);
        }
    }
    async findExpiredQuotes() {
        const now = new Date();
        return await this.quoteRepository
            .createQueryBuilder('quote')
            .leftJoinAndSelect('quote.ticket', 'ticket')
            .where('quote.status = :status', { status: quote_entity_2.QuoteStatus.PENDING })
            .andWhere('quote.expiresAt IS NOT NULL')
            .andWhere('quote.expiresAt < :now', { now })
            .andWhere('ticket.status = :ticketStatus', { ticketStatus: ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL })
            .getMany();
    }
    async processExpiredQuote(quote) {
        const operationId = `quote-expiration-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        try {
            this.logger.log(`[${operationId}] Processing expired quote ${quote.id} for ticket ${quote.ticketId}`);
            quote.status = quote_entity_2.QuoteStatus.EXPIRED;
            await this.quoteRepository.save(quote);
            if (quote.ticket) {
                quote.ticket.status = ticket_entity_2.TicketStatus.QUOTE_EXPIRED;
                await this.ticketRepository.save(quote.ticket);
                await this.sendExpirationNotifications(quote, quote.ticket);
            }
            this.logger.log(`[${operationId}] Successfully processed expired quote ${quote.id}`);
        }
        catch (error) {
            this.logger.error(`[${operationId}] Failed to process expired quote ${quote.id}:`, error);
            throw error;
        }
    }
    async sendExpirationNotifications(quote, ticket) {
        const notificationServiceUrl = this.configService.get('NOTIFICATION_SERVICE_URL', 'http://localhost:3003');
        try {
            const tenant = await this.userRepository.findOne({
                where: { id: ticket.creatorId },
            });
            let supervisor = null;
            if (ticket.supervisorId) {
                supervisor = await this.userRepository.findOne({
                    where: { id: ticket.supervisorId },
                });
            }
            if (supervisor) {
                const supervisorNotification = {
                    userId: supervisor.id,
                    type: 'QUOTE_EXPIRED',
                    title: 'Quote Expired',
                    message: `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has expired without tenant action.`,
                    data: {
                        ticketId: ticket.id,
                        ticketTitle: ticket.title,
                        quoteAmount: quote.totalCost,
                        expirationDate: quote.expiresAt,
                        action: 'CREATE_NEW_QUOTE',
                    },
                    channels: ['in_app', 'email'],
                    priority: 'MEDIUM',
                    relatedEntityId: ticket.id,
                    relatedEntityType: 'TICKET',
                };
                await this.httpService.post(`${notificationServiceUrl}/api/notifications`, supervisorNotification).toPromise();
            }
            if (tenant) {
                const tenantNotification = {
                    userId: tenant.id,
                    type: 'QUOTE_EXPIRED',
                    title: 'Quote Expired',
                    message: `The quote for ticket "${ticket.title}" has expired. Please contact your supervisor for a new quote.`,
                    data: {
                        ticketId: ticket.id,
                        ticketTitle: ticket.title,
                        quoteAmount: quote.totalCost,
                        expirationDate: quote.expiresAt,
                        action: 'CONTACT_SUPERVISOR',
                    },
                    channels: ['in_app', 'email', 'push'],
                    priority: 'MEDIUM',
                    relatedEntityId: quote.id,
                    relatedEntityType: 'QUOTE',
                };
                await this.httpService.post(`${notificationServiceUrl}/api/notifications`, tenantNotification).toPromise();
            }
            this.logger.log(`Expiration notifications sent for quote ${quote.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send expiration notifications for quote ${quote.id}:`, error);
        }
    }
    async checkQuoteExpiration(quoteId) {
        const quote = await this.quoteRepository.findOne({
            where: { id: quoteId },
        });
        if (!quote) {
            throw new Error('Quote not found');
        }
        return quote.expiresAt ? quote.expiresAt < new Date() : false;
    }
    async setQuoteExpiration(quoteId, daysUntilExpiration = 7) {
        const quote = await this.quoteRepository.findOne({
            where: { id: quoteId },
        });
        if (!quote) {
            throw new Error('Quote not found');
        }
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + daysUntilExpiration);
        quote.expiresAt = expirationDate;
        await this.quoteRepository.save(quote);
        this.logger.log(`Set expiration date for quote ${quoteId} to ${expirationDate}`);
    }
};
exports.QuoteExpirationService = QuoteExpirationService;
__decorate([
    (0, schedule_1.Cron)('0 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], QuoteExpirationService.prototype, "handleQuoteExpiration", null);
exports.QuoteExpirationService = QuoteExpirationService = QuoteExpirationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(quote_entity_1.Quote)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        axios_1.HttpService,
        config_1.ConfigService])
], QuoteExpirationService);
//# sourceMappingURL=quote-expiration.service.js.map