import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { VendorService } from '../../../zariya-user-service/src/services/vendor.service';
import { VendorNotificationService } from './vendor-notification.service';
export declare class AssignmentService {
    private readonly assignmentRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly vendorService;
    private readonly vendorNotificationService;
    private readonly logger;
    constructor(assignmentRepository: Repository<TicketAssignment>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>, vendorService: VendorService, vendorNotificationService: VendorNotificationService);
    getTechnicianAssignments(technicianId: string, status?: AssignmentStatus, page?: number, limit?: number): Promise<{
        assignments: TicketAssignment[];
        total: number;
    }>;
    acceptAssignment(assignmentId: string, technicianId: string): Promise<TicketAssignment>;
    declineAssignment(assignmentId: string, technicianId: string, reason?: string): Promise<TicketAssignment>;
    getAssignmentHistory(technicianId: string, page?: number, limit?: number): Promise<{
        assignments: TicketAssignment[];
        total: number;
        stats: {
            total: number;
            completed: number;
            declined: number;
            avgCompletionTime: number;
        };
    }>;
    reassignTicket(ticketId: string, newTechnicianId: string, supervisorId: string, notes?: string): Promise<TicketAssignment>;
    cancelAssignment(assignmentId: string, supervisorId: string, reason?: string): Promise<void>;
    private validateAssignmentAccess;
    private calculateAssignmentStats;
    private getActiveAssignmentCount;
    private cancelPendingAssignments;
    assignToVendor(ticketId: string, vendorId: string, supervisorId: string, expectedCompletionDate?: Date, quotedPrice?: number, notes?: string): Promise<TicketAssignment>;
    getVendorAssignments(vendorId: string, status?: AssignmentStatus, page?: number, limit?: number): Promise<{
        assignments: TicketAssignment[];
        total: number;
    }>;
    acceptVendorAssignment(assignmentId: string, vendorId: string): Promise<TicketAssignment>;
    completeVendorAssignment(assignmentId: string, vendorId: string, completionNotes?: string): Promise<TicketAssignment>;
    getAvailableVendors(specialization: string, serviceArea: string, limit?: number, offset?: number): Promise<{
        vendors: any[];
        total: number;
    }>;
    private validateVendorAssignmentAccess;
}
