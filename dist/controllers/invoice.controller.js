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
exports.CreateReceiptDto = exports.UpdateStatusDto = exports.InvoiceController = void 0;
const common_1 = require("@nestjs/common");
const invoice_service_1 = require("../services/invoice.service");
const jwt_auth_guard_1 = require("../guards/jwt-auth.guard");
const roles_guard_1 = require("../guards/roles.guard");
const roles_decorator_1 = require("../decorators/roles.decorator");
let InvoiceController = class InvoiceController {
    constructor(invoiceService) {
        this.invoiceService = invoiceService;
    }
    async getInvoice(id, req) {
        const invoice = await this.invoiceService.getInvoiceById(id);
        if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
            throw new common_1.BadRequestException('You can only view your own invoices');
        }
        if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
            throw new common_1.BadRequestException('You can only view invoices for your supervised tickets');
        }
        return {
            statusCode: common_1.HttpStatus.OK,
            message: 'Invoice retrieved successfully',
            data: invoice
        };
    }
    async getUserInvoices(req) {
        const invoices = await this.invoiceService.getInvoicesByUser(req.user.userId, req.user.role);
        return {
            statusCode: common_1.HttpStatus.OK,
            message: 'Invoices retrieved successfully',
            data: invoices
        };
    }
    async downloadInvoice(id, req, res) {
        try {
            const invoice = await this.invoiceService.getInvoiceById(id);
            if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
                throw new common_1.BadRequestException('You can only download your own invoices');
            }
            if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
                throw new common_1.BadRequestException('You can only download invoices for your supervised tickets');
            }
            const pdfUrl = await this.invoiceService.getInvoicePdfUrl(id);
            return {
                statusCode: common_1.HttpStatus.OK,
                message: 'Invoice download URL retrieved successfully',
                data: { downloadUrl: pdfUrl }
            };
        }
        catch (error) {
            throw new common_1.NotFoundException('Invoice not found or access denied');
        }
    }
    async updateInvoiceStatus(id, updateStatusDto, req) {
        const invoice = await this.invoiceService.updateInvoiceStatus(id, updateStatusDto.status, updateStatusDto.notes);
        return {
            statusCode: common_1.HttpStatus.OK,
            message: 'Invoice status updated successfully',
            data: invoice
        };
    }
    async createReceipt(id, createReceiptDto, req) {
        const receipt = await this.invoiceService.createReceipt(id, createReceiptDto.paymentMethod, createReceiptDto.transactionId, createReceiptDto.notes);
        return {
            statusCode: common_1.HttpStatus.CREATED,
            message: 'Receipt created successfully',
            data: receipt
        };
    }
    async getReceipt(id, req) {
        const receipt = await this.invoiceService.getReceiptById(id);
        const invoice = receipt.invoice;
        if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
            throw new common_1.BadRequestException('You can only view your own receipts');
        }
        if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
            throw new common_1.BadRequestException('You can only view receipts for your supervised tickets');
        }
        return {
            statusCode: common_1.HttpStatus.OK,
            message: 'Receipt retrieved successfully',
            data: receipt
        };
    }
    async downloadReceipt(id, req, res) {
        try {
            const receipt = await this.invoiceService.getReceiptById(id);
            const invoice = receipt.invoice;
            if (req.user.role === 'TENANT' && invoice.tenantId !== req.user.userId) {
                throw new common_1.BadRequestException('You can only download your own receipts');
            }
            if (req.user.role === 'SUPERVISOR' && invoice.supervisorId !== req.user.userId) {
                throw new common_1.BadRequestException('You can only download receipts for your supervised tickets');
            }
            const pdfUrl = await this.invoiceService.getReceiptPdfUrl(id);
            return {
                statusCode: common_1.HttpStatus.OK,
                message: 'Receipt download URL retrieved successfully',
                data: { downloadUrl: pdfUrl }
            };
        }
        catch (error) {
            throw new common_1.NotFoundException('Receipt not found or access denied');
        }
    }
};
exports.InvoiceController = InvoiceController;
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getInvoice", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getUserInvoices", null);
__decorate([
    (0, common_1.Get)(':id/download'),
    (0, common_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "downloadInvoice", null);
__decorate([
    (0, common_1.Put)(':id/status'),
    (0, roles_decorator_1.Roles)('SUPERVISOR', 'FMC_HEAD'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateStatusDto, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "updateInvoiceStatus", null);
__decorate([
    (0, common_1.Post)(':id/receipt'),
    (0, roles_decorator_1.Roles)('SUPERVISOR', 'FMC_HEAD'),
    (0, common_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CreateReceiptDto, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "createReceipt", null);
__decorate([
    (0, common_1.Get)('receipts/:id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getReceipt", null);
__decorate([
    (0, common_1.Get)('receipts/:id/download'),
    (0, common_1.Throttle)({ default: { limit: 10, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "downloadReceipt", null);
exports.InvoiceController = InvoiceController = __decorate([
    (0, common_1.Controller)('invoices'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [invoice_service_1.InvoiceService])
], InvoiceController);
class UpdateStatusDto {
}
exports.UpdateStatusDto = UpdateStatusDto;
class CreateReceiptDto {
}
exports.CreateReceiptDto = CreateReceiptDto;
//# sourceMappingURL=invoice.controller.js.map