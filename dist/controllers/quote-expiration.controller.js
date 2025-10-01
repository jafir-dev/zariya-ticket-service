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
exports.QuoteExpirationController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const quote_expiration_service_1 = require("../services/quote-expiration.service");
const set_expiration_dto_1 = require("../dto/set-expiration.dto");
let QuoteExpirationController = class QuoteExpirationController {
    constructor(quoteExpirationService) {
        this.quoteExpirationService = quoteExpirationService;
    }
    async setQuoteExpiration(quoteId, setExpirationDto) {
        await this.quoteExpirationService.setQuoteExpiration(quoteId, setExpirationDto.daysUntilExpiration);
        const quote = await this.quoteExpirationService['quoteRepository'].findOne({
            where: { id: quoteId },
            select: ['expiresAt']
        });
        return {
            message: 'Quote expiration set successfully',
            expiresAt: quote.expiresAt
        };
    }
    async checkQuoteExpiration(quoteId) {
        const isExpired = await this.quoteExpirationService.checkQuoteExpiration(quoteId);
        const quote = await this.quoteExpirationService['quoteRepository'].findOne({
            where: { id: quoteId },
            select: ['expiresAt']
        });
        return {
            expired: isExpired,
            expiresAt: quote.expiresAt
        };
    }
    async triggerExpirationCheck() {
        const expiredQuotes = await this.quoteExpirationService.findExpiredQuotes();
        const processedCount = expiredQuotes.length;
        for (const quote of expiredQuotes) {
            await this.quoteExpirationService.processExpiredQuote(quote);
        }
        return {
            message: 'Expiration check completed successfully',
            processedCount
        };
    }
};
exports.QuoteExpirationController = QuoteExpirationController;
__decorate([
    (0, common_1.Post)(':id/expiration'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Set expiration date for a quote' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Quote ID' }),
    (0, swagger_1.ApiBody)({ type: set_expiration_dto_1.SetExpirationDto }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Quote expiration set successfully'
    }),
    (0, swagger_1.ApiResponse)({
        status: 404,
        description: 'Quote not found'
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, set_expiration_dto_1.SetExpirationDto]),
    __metadata("design:returntype", Promise)
], QuoteExpirationController.prototype, "setQuoteExpiration", null);
__decorate([
    (0, common_1.Get)(':id/expiration/check'),
    (0, swagger_1.ApiOperation)({ summary: 'Check if a quote has expired' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Quote ID' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Quote expiration status retrieved successfully',
        schema: {
            type: 'object',
            properties: {
                expired: { type: 'boolean', description: 'Whether the quote has expired' },
                expiresAt: { type: 'string', format: 'date-time', description: 'When the quote expires (if set)' }
            }
        }
    }),
    (0, swagger_1.ApiResponse)({
        status: 404,
        description: 'Quote not found'
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], QuoteExpirationController.prototype, "checkQuoteExpiration", null);
__decorate([
    (0, common_1.Post)('expiration/check-all'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Manually trigger expiration check for all quotes (admin only)'
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Expiration check completed successfully',
        schema: {
            type: 'object',
            properties: {
                message: { type: 'string' },
                processedCount: { type: 'number' }
            }
        }
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], QuoteExpirationController.prototype, "triggerExpirationCheck", null);
exports.QuoteExpirationController = QuoteExpirationController = __decorate([
    (0, swagger_1.ApiTags)('Quote Expiration'),
    (0, common_1.Controller)('quotes'),
    __metadata("design:paramtypes", [quote_expiration_service_1.QuoteExpirationService])
], QuoteExpirationController);
//# sourceMappingURL=quote-expiration.controller.js.map