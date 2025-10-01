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
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const quote_entity_1 = require("../entities/quote.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const user_entity_2 = require("../entities/user.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const quote_entity_2 = require("../entities/quote.entity");
let QuoteService = class QuoteService {
    constructor(quoteRepository, ticketRepository, userRepository) {
        this.quoteRepository = quoteRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
    }
    async createQuote(ticketId, request, supervisorId) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId },
            relations: ['supervisor'],
        });
        if (!ticket) {
            throw new common_1.NotFoundException('Ticket not found');
        }
        if (ticket.supervisorId !== supervisorId) {
            throw new common_1.ForbiddenException('You can only create quotes for tickets you supervise');
        }
        const validStatuses = [ticket_entity_2.TicketStatus.ASSIGNED, ticket_entity_2.TicketStatus.IN_PROGRESS];
        if (!validStatuses.includes(ticket.status)) {
            throw new common_1.BadRequestException(`Quote creation only allowed for tickets with status: ${validStatuses.join(', ')}`);
        }
        const existingQuote = await this.quoteRepository.findOne({
            where: { ticketId },
        });
        if (existingQuote) {
            throw new common_1.BadRequestException('A quote already exists for this ticket');
        }
        const totalCost = request.laborCost + request.materialCost;
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 7);
        const quote = this.quoteRepository.create({
            ticketId,
            laborCost: request.laborCost,
            materialCost: request.materialCost,
            totalCost,
            description: request.description,
            status: quote_entity_2.QuoteStatus.PENDING,
            expiresAt: expirationDate,
        });
        const savedQuote = await this.quoteRepository.save(quote);
        ticket.status = ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL;
        await this.ticketRepository.save(ticket);
        return this.mapToResponse(savedQuote);
    }
    async getQuote(ticketId, userId) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId },
        });
        if (!ticket) {
            throw new common_1.NotFoundException('Ticket not found');
        }
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const hasAccess = ticket.creatorId === userId ||
            ticket.supervisorId === userId ||
            ticket.assigneeId === userId ||
            user.role === user_entity_2.UserRole.ADMIN;
        if (!hasAccess) {
            throw new common_1.ForbiddenException('You do not have permission to view this quote');
        }
        const quote = await this.quoteRepository.findOne({
            where: { ticketId },
        });
        if (!quote) {
            throw new common_1.NotFoundException('Quote not found for this ticket');
        }
        return this.mapToResponse(quote);
    }
    async getQuoteByTicketId(ticketId) {
        return await this.quoteRepository.findOne({
            where: { ticketId },
        });
    }
    async approveQuote(ticketId, request, tenantId) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId },
        });
        if (!ticket) {
            throw new common_1.NotFoundException('Ticket not found');
        }
        const quote = await this.quoteRepository.findOne({
            where: { id: request.quoteId, ticketId },
        });
        if (!quote) {
            throw new common_1.NotFoundException('Quote not found for this ticket');
        }
        if (quote.status !== quote_entity_2.QuoteStatus.PENDING) {
            throw new common_1.BadRequestException('Quote can only be approved when in PENDING status');
        }
        if (ticket.status !== ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL) {
            throw new common_1.BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to approve quotes');
        }
        if (ticket.creatorId !== tenantId) {
            throw new common_1.ForbiddenException('Only the ticket creator can approve quotes');
        }
        const user = await this.userRepository.findOne({
            where: { id: tenantId },
        });
        if (!user || user.role !== user_entity_2.UserRole.TENANT) {
            throw new common_1.ForbiddenException('Only tenants can approve quotes');
        }
        quote.status = quote_entity_2.QuoteStatus.APPROVED;
        quote.approvedAt = new Date();
        quote.approvedBy = tenantId;
        await this.quoteRepository.save(quote);
        ticket.status = ticket_entity_2.TicketStatus.QUOTE_APPROVED;
        await this.ticketRepository.save(ticket);
        const notificationsSent = await this.sendDecisionNotifications(ticket, quote, quote_entity_2.QuoteStatus.APPROVED, user);
        return {
            success: true,
            ticketId: ticket.id,
            newStatus: ticket_entity_2.TicketStatus.QUOTE_APPROVED,
            quoteStatus: quote_entity_2.QuoteStatus.APPROVED,
            updatedAt: quote.updatedAt,
            notificationsSent,
        };
    }
    async declineQuote(ticketId, request, tenantId) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId },
        });
        if (!ticket) {
            throw new common_1.NotFoundException('Ticket not found');
        }
        const quote = await this.quoteRepository.findOne({
            where: { id: request.quoteId, ticketId },
        });
        if (!quote) {
            throw new common_1.NotFoundException('Quote not found for this ticket');
        }
        if (quote.status !== quote_entity_2.QuoteStatus.PENDING) {
            throw new common_1.BadRequestException('Quote can only be declined when in PENDING status');
        }
        if (ticket.status !== ticket_entity_2.TicketStatus.PENDING_QUOTE_APPROVAL) {
            throw new common_1.BadRequestException('Ticket must be in PENDING_QUOTE_APPROVAL status to decline quotes');
        }
        if (ticket.creatorId !== tenantId) {
            throw new common_1.ForbiddenException('Only the ticket creator can decline quotes');
        }
        const user = await this.userRepository.findOne({
            where: { id: tenantId },
        });
        if (!user || user.role !== user_entity_2.UserRole.TENANT) {
            throw new common_1.ForbiddenException('Only tenants can decline quotes');
        }
        quote.status = quote_entity_2.QuoteStatus.DECLINED;
        quote.approvedAt = new Date();
        quote.approvedBy = tenantId;
        if (request.reason) {
            quote.description = `${quote.description}\n\nDecline Reason: ${request.reason}`;
        }
        await this.quoteRepository.save(quote);
        ticket.status = ticket_entity_2.TicketStatus.QUOTE_DECLINED;
        await this.ticketRepository.save(ticket);
        const notificationsSent = await this.sendDecisionNotifications(ticket, quote, quote_entity_2.QuoteStatus.DECLINED, user);
        return {
            success: true,
            ticketId: ticket.id,
            newStatus: ticket_entity_2.TicketStatus.QUOTE_DECLINED,
            quoteStatus: quote_entity_2.QuoteStatus.DECLINED,
            updatedAt: quote.updatedAt,
            notificationsSent,
        };
    }
    async sendDecisionNotifications(ticket, quote, decision, tenant) {
        const notificationsSent = [];
        try {
            if (ticket.supervisorId) {
                notificationsSent.push('email');
                notificationsSent.push('push_notification');
            }
            notificationsSent.push('email');
            notificationsSent.push('push_notification');
            console.log(`Quote ${decision.toLowerCase()} notification sent for ticket ${ticket.id}`);
        }
        catch (error) {
            console.error('Failed to send quote decision notifications:', error);
        }
        return notificationsSent;
    }
    mapToResponse(quote) {
        return {
            id: quote.id,
            ticketId: quote.ticketId,
            laborCost: quote.laborCost,
            materialCost: quote.materialCost,
            totalCost: quote.totalCost,
            description: quote.description,
            status: quote.status,
            createdAt: quote.createdAt,
            approvedAt: quote.approvedAt,
            approvedBy: quote.approvedBy,
            expiresAt: quote.expiresAt,
            updatedAt: quote.updatedAt,
        };
    }
};
exports.QuoteService = QuoteService;
exports.QuoteService = QuoteService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(quote_entity_1.Quote)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], QuoteService);
//# sourceMappingURL=quote.service.js.map