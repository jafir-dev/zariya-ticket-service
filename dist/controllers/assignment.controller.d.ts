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
}
