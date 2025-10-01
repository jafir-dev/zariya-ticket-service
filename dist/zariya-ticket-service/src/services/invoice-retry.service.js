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
var InvoiceRetryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceRetryService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const invoice_service_1 = require("./invoice.service");
let InvoiceRetryService = InvoiceRetryService_1 = class InvoiceRetryService {
    constructor(invoiceService) {
        this.invoiceService = invoiceService;
        this.logger = new common_1.Logger(InvoiceRetryService_1.name);
        this.maxRetries = 3;
        this.retryDelay = 5 * 60 * 1000;
    }
    async handleFailedInvoiceGenerations() {
        try {
            this.logger.log('Checking for failed invoice generations...');
        }
        catch (error) {
            this.logger.error('Error in failed invoice generation retry:', error);
        }
    }
    async retryInvoiceGeneration(ticketId, attempt = 1) {
        try {
            if (attempt > this.maxRetries) {
                this.logger.error(`Max retries reached for invoice generation for ticket ${ticketId}`);
                return;
            }
            this.logger.log(`Attempting invoice generation retry ${attempt} for ticket ${ticketId}`);
            await this.invoiceService.generateInvoiceForCompletedTicket(ticketId);
            this.logger.log(`Invoice generation retry ${attempt} succeeded for ticket ${ticketId}`);
        }
        catch (error) {
            this.logger.error(`Invoice generation retry ${attempt} failed for ticket ${ticketId}:`, error);
            const delay = this.retryDelay * Math.pow(2, attempt - 1);
            setTimeout(() => {
                this.retryInvoiceGeneration(ticketId, attempt + 1);
            }, delay);
        }
    }
    async findTicketsNeedingInvoiceRetry() {
        return [];
    }
};
exports.InvoiceRetryService = InvoiceRetryService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_5_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], InvoiceRetryService.prototype, "handleFailedInvoiceGenerations", null);
exports.InvoiceRetryService = InvoiceRetryService = InvoiceRetryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [invoice_service_1.InvoiceService])
], InvoiceRetryService);
//# sourceMappingURL=invoice-retry.service.js.map