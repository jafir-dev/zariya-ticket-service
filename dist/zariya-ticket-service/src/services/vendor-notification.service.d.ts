import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';
import { EnhancedNotificationService } from './enhanced-notification.service';
interface VendorService {
    getVendorProfile(vendorId: string): Promise<any>;
    isVendorAvailable(vendorId: string): Promise<boolean>;
    getAvailableVendors(specialization: string, serviceArea: string, limit?: number, offset?: number): Promise<Array<any>>;
    incrementCompletedJobs(vendorId: string): Promise<void>;
}
export declare class VendorNotificationService {
    private readonly notificationService;
    private readonly enhancedNotificationService;
    private readonly userRepository;
    private readonly ticketRepository;
    private readonly vendorService;
    private readonly logger;
    constructor(notificationService: NotificationService, enhancedNotificationService: EnhancedNotificationService, userRepository: Repository<User>, ticketRepository: Repository<Ticket>, vendorService: VendorService);
    notifyVendorAssignment(assignment: TicketAssignment): Promise<void>;
    notifyVendorStatusUpdate(assignment: TicketAssignment, oldStatus: string, newStatus: string): Promise<void>;
    notifyVendorCompletion(assignment: TicketAssignment, completionNotes?: string): Promise<void>;
    notifyAvailableVendors(ticket: Ticket, specialization: string, serviceArea: string, supervisor: User): Promise<void>;
    sendVendorBulkNotifications(notifications: Array<{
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
    }>): Promise<{
        success: number;
        failed: number;
        errors: Array<{
            vendorId: string;
            error: string;
        }>;
    }>;
    setupVendorDefaultNotificationPreferences(vendorId: string): Promise<void>;
    getVendorNotificationSummary(vendorId: string): Promise<{
        totalSent: number;
        byType: Record<string, number>;
        recentActivity: Array<{
            type: string;
            message: string;
            timestamp: Date;
        }>;
    }>;
    private logVendorNotificationMetrics;
    private updateVendorPerformanceMetrics;
}
export {};
