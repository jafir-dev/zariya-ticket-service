import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User, UserRole } from '../entities/user.entity';
import { NotificationService } from './notification.service';
import { EnhancedNotificationService } from './enhanced-notification.service';
import { NotificationCategory, NotificationType } from '../entities/tenant-preference.entity';
// Vendor service interface for cross-service communication
interface VendorService {
  getVendorProfile(vendorId: string): Promise<any>;
  isVendorAvailable(vendorId: string): Promise<boolean>;
  getAvailableVendors(specialization: string, serviceArea: string, limit?: number, offset?: number): Promise<Array<any>>;
  incrementCompletedJobs(vendorId: string): Promise<void>;
}

@Injectable()
export class VendorNotificationService {
  private readonly logger = new Logger(VendorNotificationService.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly enhancedNotificationService: EnhancedNotificationService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    private readonly vendorService: VendorService,
  ) {}

  async notifyVendorAssignment(assignment: TicketAssignment): Promise<void> {
    try {
      // Get all related entities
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

      // Send notification using the base notification service
      await this.notificationService.sendVendorAssignmentNotification(
        assignment,
        vendor,
        ticket,
        supervisor
      );

      // Log vendor-specific metrics
      await this.logVendorNotificationMetrics('VENDOR_ASSIGNMENT', vendor.id, assignment.id);

      this.logger.log(`Vendor assignment notification sent for assignment ${assignment.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor assignment notification for assignment ${assignment.id}:`, error);
      // Don't throw error to avoid breaking the assignment flow
    }
  }

  async notifyVendorStatusUpdate(
    assignment: TicketAssignment,
    oldStatus: string,
    newStatus: string
  ): Promise<void> {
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

      // Send notification
      await this.notificationService.sendVendorStatusUpdateNotification(
        assignment,
        vendor,
        ticket,
        oldStatus,
        newStatus
      );

      // Log metrics
      await this.logVendorNotificationMetrics('VENDOR_STATUS_UPDATE', vendor.id, assignment.id);

      this.logger.log(`Vendor status update notification sent for assignment ${assignment.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor status update notification for assignment ${assignment.id}:`, error);
    }
  }

  async notifyVendorCompletion(
    assignment: TicketAssignment,
    completionNotes?: string
  ): Promise<void> {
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

      // Send completion notification
      await this.notificationService.sendVendorCompletionNotification(
        assignment,
        vendor,
        ticket,
        completionNotes
      );

      // Update vendor performance metrics
      await this.updateVendorPerformanceMetrics(vendor.id);

      // Log metrics
      await this.logVendorNotificationMetrics('VENDOR_COMPLETION', vendor.id, assignment.id);

      this.logger.log(`Vendor completion notification sent for assignment ${assignment.id}`);
    } catch (error) {
      this.logger.error(`Failed to send vendor completion notification for assignment ${assignment.id}:`, error);
    }
  }

  async notifyAvailableVendors(
    ticket: Ticket,
    specialization: string,
    serviceArea: string,
    supervisor: User
  ): Promise<void> {
    try {
      // Get available vendors for this specialization and area
      const availableVendors = await this.vendorService.getAvailableVendors(
        specialization as any,
        serviceArea,
        50, // Limit to prevent spam
        0
      );

      if (!availableVendors || availableVendors.length === 0) {
        this.logger.log(`No available vendors found for specialization: ${specialization}, area: ${serviceArea}`);
        return;
      }

      // Send quote request notifications to available vendors
      for (const vendorData of availableVendors) {
        try {
          const vendor = await this.userRepository.findOne({
            where: { id: vendorData.userId },
            relations: [],
          });

          if (vendor && vendor.role === UserRole.VENDOR) {
            await this.notificationService.sendVendorQuoteRequestNotification(
              ticket,
              vendor,
              supervisor,
              specialization,
              serviceArea
            );

            await this.logVendorNotificationMetrics('VENDOR_QUOTE_REQUEST', vendor.id, ticket.id);
          }
        } catch (error) {
          this.logger.error(`Failed to send quote request to vendor ${vendorData.userId}:`, error);
          // Continue with other vendors
        }
      }

      this.logger.log(`Quote request notifications sent to ${availableVendors.length} vendors for ticket ${ticket.id}`);
    } catch (error) {
      this.logger.error(`Failed to send quote request notifications for ticket ${ticket.id}:`, error);
    }
  }

  async sendVendorBulkNotifications(
    notifications: Array<{
      type: 'VENDOR_ASSIGNMENT' | 'VENDOR_STATUS_UPDATE' | 'VENDOR_COMPLETION' | 'VENDOR_QUOTE_REQUEST';
      assignment?: TicketAssignment;
      ticket?: Ticket;
      vendorId: string;
      supervisorId?: string;
      oldStatus?: string;
      newStatus?: string;
      completionNotes?: string;
      specialization?: string;
      serviceArea?: string;
    }>
  ): Promise<{
    success: number;
    failed: number;
    errors: Array<{ vendorId: string; error: string }>;
  }> {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ vendorId: string; error: string }>,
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
              await this.notifyVendorStatusUpdate(
                notification.assignment,
                notification.oldStatus,
                notification.newStatus
              );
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
                await this.notifyAvailableVendors(
                  notification.ticket,
                  notification.specialization,
                  notification.serviceArea,
                  supervisor
                );
              }
            }
            break;
        }

        results.success++;
      } catch (error) {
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

  async setupVendorDefaultNotificationPreferences(vendorId: string): Promise<void> {
    try {
      // This would integrate with tenant preference service for vendors
      // For now, we'll log the setup
      this.logger.log(`Default notification preferences would be set up for vendor ${vendorId}`);
    } catch (error) {
      this.logger.error(`Failed to setup default notification preferences for vendor ${vendorId}:`, error);
    }
  }

  async getVendorNotificationSummary(vendorId: string): Promise<{
    totalSent: number;
    byType: Record<string, number>;
    recentActivity: Array<{
      type: string;
      message: string;
      timestamp: Date;
    }>;
  }> {
    try {
      // This would query notification logs for the vendor
      // For now, return mock data
      return {
        totalSent: 0,
        byType: {},
        recentActivity: [],
      };
    } catch (error) {
      this.logger.error(`Failed to get notification summary for vendor ${vendorId}:`, error);
      throw error;
    }
  }

  private async logVendorNotificationMetrics(
    type: string,
    vendorId: string,
    relatedId: string
  ): Promise<void> {
    try {
      // This would log metrics to a metrics service or database
      this.logger.log(`Vendor notification metric logged: ${type}, vendor: ${vendorId}, related: ${relatedId}`);
    } catch (error) {
      this.logger.error(`Failed to log vendor notification metrics:`, error);
    }
  }

  private async updateVendorPerformanceMetrics(vendorId: string): Promise<void> {
    try {
      // Update vendor performance metrics in vendor profile
      await this.vendorService.incrementCompletedJobs(vendorId);
      this.logger.log(`Vendor performance metrics updated for vendor ${vendorId}`);
    } catch (error) {
      this.logger.error(`Failed to update vendor performance metrics for vendor ${vendorId}:`, error);
    }
  }
}