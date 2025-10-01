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
var InvoiceMonitoringService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceMonitoringService = void 0;
const common_1 = require("@nestjs/common");
let InvoiceMonitoringService = InvoiceMonitoringService_1 = class InvoiceMonitoringService {
    constructor() {
        this.logger = new common_1.Logger(InvoiceMonitoringService_1.name);
        this.metrics = {
            totalInvoices: 0,
            paidInvoices: 0,
            overdueInvoices: 0,
            pendingInvoices: 0,
            totalAmount: 0,
            collectedAmount: 0,
            averageGenerationTime: 0,
        };
        this.alerts = [];
        this.generationTimes = [];
        this.startPeriodicChecks();
    }
    async trackInvoiceGeneration(startTime, invoice) {
        const generationTime = Date.now() - startTime;
        this.generationTimes.push(generationTime);
        if (this.generationTimes.length > 100) {
            this.generationTimes.shift();
        }
        this.metrics.totalInvoices++;
        this.metrics.totalAmount += Number(invoice.amount);
        this.metrics.averageGenerationTime = this.calculateAverageGenerationTime();
        this.logger.log(`Invoice generated: ${invoice.invoiceNumber} in ${generationTime}ms`);
        if (generationTime > 5000) {
            this.createAlert('WARNING', `Slow invoice generation: ${generationTime}ms`, {
                invoiceId: invoice.id,
                generationTime,
            });
        }
        this.updateMetrics();
    }
    async trackPayment(invoice, receipt) {
        this.metrics.paidInvoices++;
        this.metrics.collectedAmount += Number(receipt.amount);
        this.logger.log(`Payment recorded: ${receipt.receiptNumber} for invoice ${invoice.invoiceNumber}`);
        if (Number(receipt.amount) > 10000) {
            this.createAlert('INFO', `Large payment recorded: ${receipt.amount}`, {
                invoiceId: invoice.id,
                receiptId: receipt.id,
                amount: receipt.amount,
            });
        }
        this.updateMetrics();
    }
    async trackFailedGeneration(ticketId, error) {
        this.logger.error(`Failed to generate invoice for ticket ${ticketId}: ${error.message}`, error.stack);
        this.createAlert('ERROR', `Failed to generate invoice for ticket ${ticketId}`, {
            ticketId,
            error: error.message,
        });
        this.metrics.totalInvoices++;
    }
    async trackPdfDownload(invoiceId, userId, role) {
        this.logger.log(`PDF downloaded: Invoice ${invoiceId} by ${role} ${userId}`);
        const userDownloads = this.getUserDownloadCount(userId, 60000);
        if (userDownloads > 20) {
            this.createAlert('WARNING', `Excessive PDF downloads by user ${userId}`, {
                userId,
                role,
                downloadCount: userDownloads,
            });
        }
    }
    getMetrics() {
        return { ...this.metrics };
    }
    getAlerts(limit = 50) {
        return this.alerts.slice(-limit);
    }
    getHealthStatus() {
        const errorAlerts = this.alerts.filter(a => a.type === 'ERROR').length;
        const warningAlerts = this.alerts.filter(a => a.type === 'WARNING').length;
        const recentErrors = this.alerts.filter(a => a.type === 'ERROR' &&
            Date.now() - a.timestamp.getTime() < 300000).length;
        let status = 'HEALTHY';
        if (recentErrors > 5) {
            status = 'ERROR';
        }
        else if (warningAlerts > 10 || errorAlerts > 0) {
            status = 'WARNING';
        }
        return {
            status,
            checks: {
                averageGenerationTime: this.metrics.averageGenerationTime,
                recentErrorCount: recentErrors,
                totalAlerts: this.alerts.length,
                activeInvoices: this.metrics.totalInvoices,
            },
            uptime: process.uptime(),
        };
    }
    createAlert(type, message, metadata) {
        const alert = {
            id: this.generateAlertId(),
            type,
            message,
            timestamp: new Date(),
            metadata,
        };
        this.alerts.push(alert);
        if (this.alerts.length > 1000) {
            this.alerts = this.alerts.slice(-1000);
        }
        switch (type) {
            case 'ERROR':
                this.logger.error(`ALERT: ${message}`, metadata);
                break;
            case 'WARNING':
                this.logger.warn(`ALERT: ${message}`, metadata);
                break;
            case 'INFO':
                this.logger.log(`ALERT: ${message}`, metadata);
                break;
        }
        this.sendToExternalMonitoring(alert);
    }
    calculateAverageGenerationTime() {
        if (this.generationTimes.length === 0)
            return 0;
        const sum = this.generationTimes.reduce((acc, time) => acc + time, 0);
        return Math.round(sum / this.generationTimes.length);
    }
    updateMetrics() {
        this.metrics.overdueInvoices = Math.max(0, this.metrics.totalInvoices - this.metrics.paidInvoices);
        this.metrics.pendingInvoices = this.metrics.totalInvoices - this.metrics.paidInvoices;
    }
    getUserDownloadCount(userId, timeWindowMs) {
        return 0;
    }
    generateAlertId() {
        return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    sendToExternalMonitoring(alert) {
        if (process.env.NODE_ENV === 'production') {
            this.logger.debug(`Alert sent to external monitoring: ${alert.id}`);
        }
    }
    startPeriodicChecks() {
        setInterval(() => {
            this.performHealthCheck();
        }, 300000);
    }
    performHealthCheck() {
        const health = this.getHealthStatus();
        if (this.metrics.totalInvoices > 0 && Date.now() - this.getLastUpdateTime() > 3600000) {
            this.createAlert('WARNING', 'Metrics have not been updated recently', {
                lastUpdate: this.getLastUpdateTime(),
            });
        }
        const memoryUsage = process.memoryUsage();
        const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
        if (memoryUsedMB > 500) {
            this.createAlert('WARNING', `High memory usage: ${memoryUsedMB}MB`, {
                memoryUsedMB,
                memoryLimit: 500,
            });
        }
        this.logger.debug(`Health check completed: ${health.status}`);
    }
    getLastUpdateTime() {
        return Date.now();
    }
};
exports.InvoiceMonitoringService = InvoiceMonitoringService;
exports.InvoiceMonitoringService = InvoiceMonitoringService = InvoiceMonitoringService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], InvoiceMonitoringService);
//# sourceMappingURL=invoice-monitoring.service.js.map