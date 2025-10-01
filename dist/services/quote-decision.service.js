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
var QuoteDecisionService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteDecisionService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("@nestjs/axios");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const quote_entity_1 = require("../entities/quote.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const user_entity_2 = require("../entities/user.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const quote_entity_2 = require("../entities/quote.entity");
const config_1 = require("@nestjs/config");
let QuoteDecisionService = QuoteDecisionService_1 = class QuoteDecisionService {
    constructor(quoteRepository, ticketRepository, userRepository, httpService, configService) {
        this.quoteRepository = quoteRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.httpService = httpService;
        this.configService = configService;
        this.logger = new common_1.Logger(QuoteDecisionService_1.name);
    }
    async approveQuote(ticketId, request, tenantId) {
        return await this.makeQuoteDecision(ticketId, request.quoteId, tenantId, quote_entity_2.QuoteStatus.APPROVED);
    }
    async declineQuote(ticketId, request, tenantId) {
        return await this.makeQuoteDecision(ticketId, request.quoteId, tenantId, quote_entity_2.QuoteStatus.DECLINED, request.reason);
    }
    async makeQuoteDecision(ticketId, quoteId, tenantId, decision, reason) {
        const startTime = Date.now();
        const operationId = `quote-decision-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.logger.log(`[${operationId}] Starting quote decision process for ticket ${ticketId}, quote ${quoteId}, decision: ${decision}`);
        try {
            const validationStartTime = Date.now();
            const ticket = await this.ticketRepository.findOne({
                where: { id: ticketId },
            });
            const validationTime = Date.now() - validationStartTime;
            this.logger.debug(`[${operationId}] Ticket validation took ${validationTime}ms`);
            if (!ticket) {
                this.logger.warn(`[${operationId}] Ticket not found: ${ticketId}`);
                throw new common_1.NotFoundException('Ticket not found');
            }
            const quoteValidationStartTime = Date.now();
            const quote = await this.quoteRepository.findOne({
                where: { id: quoteId, ticketId },
            });
            const quoteValidationTime = Date.now() - quoteValidationStartTime;
            this.logger.debug(`[${operationId}] Quote validation took ${quoteValidationTime}ms`);
            if (!quote) {
                this.logger.warn(`[${operationId}] Quote not found for ticket: ${ticketId}, quote: ${quoteId}`);
                throw new common_1.NotFoundException('Quote not found for this ticket');
            }
            if (quote.status !== quote_entity_2.QuoteStatus.PENDING) {
                this.logger.warn(`[${operationId}] Quote not in PENDING status: ${quote.status}`);
                throw new common_1.BadRequestException('Quote can only be approved or declined when in PENDING status');
            }
            if (quote.expiresAt && quote.expiresAt < new Date()) {
                this.logger.warn(`[${operationId}] Quote expired on: ${quote.expiresAt}`);
                throw new common_1.BadRequestException('Quote has expired and can no longer be approved or declined');
            }
            if (ticket.status !== ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL) {
                this.logger.warn(`[${operationId}] Ticket not in PENDING_QUOTE_APPROVAL status: ${ticket.status}`);
                throw new common_1.BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to make quote decisions');
            }
            if (ticket.creatorId !== tenantId) {
                this.logger.warn(`[${operationId}] Tenant ${tenantId} not creator of ticket ${ticketId}`);
                throw new common_1.ForbiddenException('Only the ticket creator can approve or decline quotes');
            }
            const userValidationStartTime = Date.now();
            const user = await this.userRepository.findOne({
                where: { id: tenantId },
            });
            const userValidationTime = Date.now() - userValidationStartTime;
            this.logger.debug(`[${operationId}] User validation took ${userValidationTime}ms`);
            if (!user || user.role !== user_entity_2.UserRole.TENANT) {
                this.logger.warn(`[${operationId}] User ${tenantId} not found or not a tenant`);
                throw new common_1.ForbiddenException('Only tenants can approve or decline quotes');
            }
            const quoteUpdateStartTime = Date.now();
            quote.status = decision;
            quote.approvedAt = new Date();
            quote.approvedBy = tenantId;
            if (reason) {
                quote.description = `${quote.description}\n\nDecline Reason: ${reason}`;
            }
            await this.quoteRepository.save(quote);
            const quoteUpdateTime = Date.now() - quoteUpdateStartTime;
            this.logger.debug(`[${operationId}] Quote update took ${quoteUpdateTime}ms`);
            const ticketUpdateStartTime = Date.now();
            const newTicketStatus = decision === quote_entity_2.QuoteStatus.APPROVED
                ? ticket_entity_2.TicketStatus.QUOTE_APPROVED
                : ticket_entity_2.TicketStatus.QUOTE_DECLINED;
            ticket.status = newTicketStatus;
            await this.ticketRepository.save(ticket);
            const ticketUpdateTime = Date.now() - ticketUpdateStartTime;
            this.logger.debug(`[${operationId}] Ticket update took ${ticketUpdateTime}ms`);
            const notificationStartTime = Date.now();
            const notificationsSent = await this.sendDecisionNotifications(ticket, quote, decision, user);
            const notificationTime = Date.now() - notificationStartTime;
            this.logger.debug(`[${operationId}] Notification sending took ${notificationTime}ms`);
            const totalTime = Date.now() - startTime;
            this.logger.log(`[${operationId}] Quote decision completed successfully in ${totalTime}ms | Decision: ${decision} | Quote: $${quote.totalCost} | Notifications: ${notificationsSent.length}`);
            return {
                success: true,
                ticketId: ticket.id,
                newStatus: newTicketStatus,
                quoteStatus: decision,
                updatedAt: quote.updatedAt,
                notificationsSent,
                performanceMetrics: {
                    totalTime,
                    validationTime: validationTime + quoteValidationTime + userValidationTime,
                    updateTime: quoteUpdateTime + ticketUpdateTime,
                    notificationTime,
                },
            };
        }
        catch (error) {
            const totalTime = Date.now() - startTime;
            this.logger.error(`[${operationId}] Quote decision failed after ${totalTime}ms | Error: ${error.message}`, error.stack);
            throw error;
        }
    }
    async sendDecisionNotifications(ticket, quote, decision, tenant) {
        const notificationsSent = [];
        const notificationServiceUrl = this.configService.get('NOTIFICATION_SERVICE_URL', 'http://localhost:3003');
        try {
            let supervisor = null;
            if (ticket.supervisorId) {
                supervisor = await this.userRepository.findOne({
                    where: { id: ticket.supervisorId },
                });
            }
            if (supervisor) {
                const notificationPayload = {
                    userId: supervisor.id,
                    type: decision === quote_entity_2.QuoteStatus.APPROVED ? 'QUOTE_APPROVED' : 'QUOTE_DECLINED',
                    title: decision === quote_entity_2.QuoteStatus.APPROVED ? 'Quote Approved' : 'Quote Declined',
                    message: decision === quote_entity_2.QuoteStatus.APPROVED
                        ? `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has been approved by ${tenant.firstName} ${tenant.lastName}.`
                        : `The quote of $${quote.totalCost.toFixed(2)} for ticket "${ticket.title}" has been declined by ${tenant.firstName} ${tenant.lastName}.`,
                    data: {
                        ticketId: ticket.id,
                        ticketTitle: ticket.title,
                        quoteAmount: quote.totalCost,
                        tenantName: `${tenant.firstName} ${tenant.lastName}`,
                        reason: decision === quote_entity_2.QuoteStatus.DECLINED ? quote.description.split('Decline Reason: ')[1] : null,
                        action: decision === quote_entity_2.QuoteStatus.APPROVED ? 'VIEW_TICKET' : 'CREATE_NEW_QUOTE',
                    },
                    channels: ['in_app', 'email'],
                    priority: decision === quote_entity_2.QuoteStatus.DECLINED ? 'HIGH' : 'MEDIUM',
                    relatedEntityId: ticket.id,
                    relatedEntityType: 'TICKET',
                };
                await this.httpService.post(`${notificationServiceUrl}/api/notifications`, notificationPayload).toPromise();
                if (!notificationsSent.includes('email'))
                    notificationsSent.push('email');
                if (!notificationsSent.includes('in_app'))
                    notificationsSent.push('in_app');
            }
            const tenantConfirmationPayload = {
                userId: tenant.id,
                type: decision === quote_entity_2.QuoteStatus.APPROVED ? 'QUOTE_APPROVAL_CONFIRMATION' : 'QUOTE_DECLINE_CONFIRMATION',
                title: decision === quote_entity_2.QuoteStatus.APPROVED ? 'Quote Approval Confirmed' : 'Quote Decline Confirmed',
                message: decision === quote_entity_2.QuoteStatus.APPROVED
                    ? `Your approval for the quote of $${quote.totalCost.toFixed(2)} has been confirmed. Work will begin shortly.`
                    : `Your decline for the quote of $${quote.totalCost.toFixed(2)} has been confirmed.`,
                data: {
                    ticketId: ticket.id,
                    ticketTitle: ticket.title,
                    quoteAmount: quote.totalCost,
                    decision: decision.toLowerCase(),
                    action: 'VIEW_TICKET',
                },
                channels: ['in_app', 'email', 'push'],
                priority: 'MEDIUM',
                relatedEntityId: quote.id,
                relatedEntityType: 'QUOTE',
            };
            await this.httpService.post(`${notificationServiceUrl}/api/notifications`, tenantConfirmationPayload).toPromise();
            if (!notificationsSent.includes('email'))
                notificationsSent.push('email');
            if (!notificationsSent.includes('in_app'))
                notificationsSent.push('in_app');
            if (!notificationsSent.includes('push'))
                notificationsSent.push('push');
            console.log(`Quote ${decision.toLowerCase()} notification sent for ticket ${ticket.id}`);
        }
        catch (error) {
            console.error('Failed to send quote decision notifications:', error);
        }
        return notificationsSent;
    }
};
exports.QuoteDecisionService = QuoteDecisionService;
exports.QuoteDecisionService = QuoteDecisionService = QuoteDecisionService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(quote_entity_1.Quote)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        axios_1.HttpService,
        config_1.ConfigService])
], QuoteDecisionService);
//# sourceMappingURL=quote-decision.service.js.map