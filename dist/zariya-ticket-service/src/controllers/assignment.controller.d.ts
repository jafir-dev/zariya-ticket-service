import { AssignmentService } from '../services/assignment.service';
import { TicketAssignment } from '../entities/assignment.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
export declare class AssignmentController {
    private readonly assignmentService;
    constructor(assignmentService: AssignmentService);
    getTechnicianAssignments(status?: AssignmentStatus, page?: number, limit?: number, req?: any): Promise<{
        success: boolean;
        message: string;
        data: {
            assignments: TicketAssignment[];
            pagination: {
                page: number;
                limit: number;
                total: number;
                pages: number;
            };
        };
    }>;
    getAssignmentHistory(page?: number, limit?: number, req?: any): Promise<{
        success: boolean;
        message: string;
        data: {
            assignments: TicketAssignment[];
            total: number;
            stats: {
                total: number;
                completed: number;
                declined: number;
                avgCompletionTime: number;
            };
        };
    }>;
    acceptAssignment(assignmentId: string, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    declineAssignment(assignmentId: string, body: {
        reason?: string;
    }, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    reassignTicket(ticketId: string, body: {
        technicianId: string;
        notes?: string;
    }, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    cancelAssignment(assignmentId: string, body: {
        reason?: string;
    }, req?: any): Promise<{
        success: boolean;
        message: string;
    }>;
    getTechnicianStats(req?: any): Promise<{
        success: boolean;
        message: string;
        data: {
            total: number;
            completed: number;
            declined: number;
            avgCompletionTime: number;
        };
    }>;
    assignToVendor(body: {
        ticketId: string;
        vendorId: string;
        expectedCompletionDate?: Date;
        quotedPrice?: number;
        notes?: string;
    }, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    getVendorAssignments(status?: AssignmentStatus, page?: number, limit?: number, req?: any): Promise<{
        success: boolean;
        message: string;
        data: {
            assignments: TicketAssignment[];
            pagination: {
                page: number;
                limit: number;
                total: number;
                pages: number;
            };
        };
    }>;
    acceptVendorAssignment(assignmentId: string, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    completeVendorAssignment(assignmentId: string, body: {
        completionNotes?: string;
    }, req?: any): Promise<{
        success: boolean;
        message: string;
        data: TicketAssignment;
    }>;
    getAvailableVendors(specialization: string, serviceArea: string, limit?: number, offset?: number): Promise<{
        success: boolean;
        message: string;
        data: {
            vendors: any[];
            pagination: {
                limit: number;
                offset: number;
                total: number;
            };
        };
    }>;
}
