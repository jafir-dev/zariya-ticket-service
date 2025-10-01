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
var VendorNotificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.VendorNotificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const notification_service_1 = require("./notification.service");
const enhanced_notification_service_1 = require("./enhanced-notification.service");
let VendorNotificationService = VendorNotificationService_1 = class VendorNotificationService {
    constructor(notificationService, enhancedNotificationService, userRepository, ticketRepository, vendorService) {
        this.notificationService = notificationService;
        this.enhancedNotificationService = enhancedNotificationService;
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.vendorService = vendorService;
        this.logger = new common_1.Logger(VendorNotificationService_1.name);
    }
    async notifyVendorAssignment(assignment) {
        try {
            const [vendor, ticket, supervisor] = await Promise.all([
                this.userRepository.findOne({
                    where: { id: assignment.vendorId },
                    relations: [],
                }),
                this.ticketRepository.findOne({
                    where: { id: assignment.ticketId },
                    relations: ['supervisor', 'tenant'],
                }),
                this.userRepository.findOne({
                    where: { id: assignment.supervisorId },
                }),
            ]);
            if (!vendor || !ticket || !supervisor) {
                this.logger.error('Missing required entities for vendor assignment notification');
                return;
            }
            await this.notificationService.sendVendorAssignmentNotification(assignment, vendor, ticket, supervisor);
            await this.logVendorNotificationMetrics('VENDOR_ASSIGNMENT', vendor.id, assignment.id);
            this.logger.log(`Vendor assignment notification sent for assignment ${assignment.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor assignment notification for assignment ${assignment.id}:`, error);
        }
    }
    async notifyVendorStatusUpdate(assignment, oldStatus, newStatus) {
        try {
            const [vendor, ticket] = await Promise.all([
                this.userRepository.findOne({
                    where: { id: assignment.vendorId },
                    relations: [],
                }),
                this.ticketRepository.findOne({
                    where: { id: assignment.ticketId },
                    relations: ['supervisor', 'tenant'],
                }),
            ]);
            if (!vendor || !ticket) {
                this.logger.error('Missing required entities for vendor status update notification');
                return;
            }
            await this.notificationService.sendVendorStatusUpdateNotification(assignment, vendor, ticket, oldStatus, newStatus);
            await this.logVendorNotificationMetrics('VENDOR_STATUS_UPDATE', vendor.id, assignment.id);
            this.logger.log(`Vendor status update notification sent for assignment ${assignment.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor status update notification for assignment ${assignment.id}:`, error);
        }
    }
    async notifyVendorCompletion(assignment, completionNotes) {
        try {
            const [vendor, ticket] = await Promise.all([
                this.userRepository.findOne({
                    where: { id: assignment.vendorId },
                    relations: [],
                }),
                this.ticketRepository.findOne({
                    where: { id: assignment.ticketId },
                    relations: ['supervisor', 'tenant'],
                }),
            ]);
            if (!vendor || !ticket) {
                this.logger.error('Missing required entities for vendor completion notification');
                return;
            }
            await this.notificationService.sendVendorCompletionNotification(assignment, vendor, ticket, completionNotes);
            await this.updateVendorPerformanceMetrics(vendor.id);
            await this.logVendorNotificationMetrics('VENDOR_COMPLETION', vendor.id, assignment.id);
            this.logger.log(`Vendor completion notification sent for assignment ${assignment.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send vendor completion notification for assignment ${assignment.id}:`, error);
        }
    }
    async notifyAvailableVendors(ticket, specialization, serviceArea, supervisor) {
        try {
            const availableVendors = await this.vendorService.getAvailableVendors(specialization, serviceArea, 50, 0);
            if (!availableVendors || availableVendors.length === 0) {
                this.logger.log(`No available vendors found for specialization: ${specialization}, area: ${serviceArea}`);
                return;
            }
            for (const vendorData of availableVendors) {
                try {
                    const vendor = await this.userRepository.findOne({
                        where: { id: vendorData.userId },
                        relations: [],
                    });
                    if (vendor && vendor.role === user_entity_1.UserRole.VENDOR) {
                        await this.notificationService.sendVendorQuoteRequestNotification(ticket, vendor, supervisor, specialization, serviceArea);
                        await this.logVendorNotificationMetrics('VENDOR_QUOTE_REQUEST', vendor.id, ticket.id);
                    }
                }
                catch (error) {
                    this.logger.error(`Failed to send quote request to vendor ${vendorData.userId}:`, error);
                }
            }
            this.logger.log(`Quote request notifications sent to ${availableVendors.length} vendors for ticket ${ticket.id}`);
        }
        catch (error) {
            this.logger.error(`Failed to send quote request notifications for ticket ${ticket.id}:`, error);
        }
    }
    async sendVendorBulkNotifications(notifications) {
        const results = {
            success: 0,
            failed: 0,
            errors: [],
        };
        for (const notification of notifications) {
            try {
                switch (notification.type) {
                    case 'VENDOR_ASSIGNMENT':
                        if (notification.assignment) {
                            await this.notifyVendorAssignment(notification.assignment);
                        }
                        break;
                    case 'VENDOR_STATUS_UPDATE':
                        if (notification.assignment && notification.oldStatus && notification.newStatus) {
                            await this.notifyVendorStatusUpdate(notification.assignment, notification.oldStatus, notification.newStatus);
                        }
                        break;
                    case 'VENDOR_COMPLETION':
                        if (notification.assignment) {
                            await this.notifyVendorCompletion(notification.assignment, notification.completionNotes);
                        }
                        break;
                    case 'VENDOR_QUOTE_REQUEST':
                        if (notification.ticket && notification.supervisorId && notification.specialization && notification.serviceArea) {
                            const supervisor = await this.userRepository.findOne({
                                where: { id: notification.supervisorId },
                            });
                            if (supervisor) {
                                await this.notifyAvailableVendors(notification.ticket, notification.specialization, notification.serviceArea, supervisor);
                            }
                        }
                        break;
                }
                results.success++;
            }
            catch (error) {
                results.failed++;
                results.errors.push({
                    vendorId: notification.vendorId,
                    error: error.message,
                });
            }
        }
        this.logger.log(`Bulk vendor notifications completed: ${results.success} successful, ${results.failed} failed`);
        return results;
    }
    async setupVendorDefaultNotificationPreferences(vendorId) {
        try {
            this.logger.log(`Default notification preferences would be set up for vendor ${vendorId}`);
        }
        catch (error) {
            this.logger.error(`Failed to setup default notification preferences for vendor ${vendorId}:`, error);
        }
    }
    async getVendorNotificationSummary(vendorId) {
        try {
            return {
                totalSent: 0,
                byType: {},
                recentActivity: [],
            };
        }
        catch (error) {
            this.logger.error(`Failed to get notification summary for vendor ${vendorId}:`, error);
            throw error;
        }
    }
    async logVendorNotificationMetrics(type, vendorId, relatedId) {
        try {
            this.logger.log(`Vendor notification metric logged: ${type}, vendor: ${vendorId}, related: ${relatedId}`);
        }
        catch (error) {
            this.logger.error(`Failed to log vendor notification metrics:`, error);
        }
    }
    async updateVendorPerformanceMetrics(vendorId) {
        try {
            await this.vendorService.incrementCompletedJobs(vendorId);
            this.logger.log(`Vendor performance metrics updated for vendor ${vendorId}`);
        }
        catch (error) {
            this.logger.error(`Failed to update vendor performance metrics for vendor ${vendorId}:`, error);
        }
    }
};
exports.VendorNotificationService = VendorNotificationService;
exports.VendorNotificationService = VendorNotificationService = VendorNotificationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(3, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __metadata("design:paramtypes", [notification_service_1.NotificationService,
        enhanced_notification_service_1.EnhancedNotificationService,
        typeorm_2.Repository,
        typeorm_2.Repository, Object])
], VendorNotificationService);
//# sourceMappingURL=vendor-notification.service.js.map