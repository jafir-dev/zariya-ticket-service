import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
export declare class AssignmentService {
    private readonly assignmentRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly logger;
    constructor(assignmentRepository: Repository<TicketAssignment>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>);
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
}
