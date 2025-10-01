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
var TicketCompletionListener_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketCompletionListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const invoice_service_1 = require("./invoice.service");
let TicketCompletionListener = TicketCompletionListener_1 = class TicketCompletionListener {
    constructor(invoiceService) {
        this.invoiceService = invoiceService;
        this.logger = new common_1.Logger(TicketCompletionListener_1.name);
    }
    async handleTicketCompletion(payload) {
        try {
            this.logger.log(`Received ticket completion event for ticket ${payload.ticketId}`);
            if (payload.hasApprovedQuote) {
                await this.invoiceService.generateInvoiceForCompletedTicket(payload.ticketId);
                this.logger.log(`Successfully generated invoice for completed ticket ${payload.ticketId}`);
            }
            else {
                this.logger.log(`Skipping invoice generation for ticket ${payload.ticketId} - no approved quote`);
            }
        }
        catch (error) {
            this.logger.error(`Error handling ticket completion for ticket ${payload.ticketId}:`, error);
        }
    }
};
exports.TicketCompletionListener = TicketCompletionListener;
__decorate([
    (0, event_emitter_1.OnEvent)('ticket.completed'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TicketCompletionListener.prototype, "handleTicketCompletion", null);
exports.TicketCompletionListener = TicketCompletionListener = TicketCompletionListener_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [invoice_service_1.InvoiceService])
], TicketCompletionListener);
//# sourceMappingURL=ticket-completion.listener.js.map