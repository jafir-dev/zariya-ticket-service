import { AssignmentStatus } from '../entities/assignment.entity';
import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
export declare class AssignmentTicketResponse {
    id: string;
    title: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    propertyId: string;
    propertyName: string;
    unitNumber?: string;
    floor?: string;
    area?: string;
}
export declare class AssignmentUserResponse {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
}
export declare class AssignmentResponse {
    id: string;
    status: AssignmentStatus;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
    ticket: AssignmentTicketResponse;
    supervisor: AssignmentUserResponse;
    technician: AssignmentUserResponse;
}
export declare class AssignmentListResponse {
    assignments: AssignmentResponse[];
    total: number;
    page: number;
    limit: number;
}
export declare class AssignmentHistoryResponse {
    assignments: AssignmentResponse[];
    total: number;
    stats: {
        total: number;
        completed: number;
        declined: number;
        avgCompletionTime: number;
    };
    page: number;
    limit: number;
}
export declare class TechnicianStatsResponse {
    total: number;
    completed: number;
    declined: number;
    avgCompletionTime: number;
    completionRate: number;
    activeAssignments: number;
}
