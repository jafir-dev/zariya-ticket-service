import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
export declare class MediaFileResponse {
    id: string;
    filename: string;
    mimeType: string;
    fileSize: number;
    category: string;
    storagePath: string;
    createdAt: Date;
}
export declare class TicketAssignmentResponse {
    id: string;
    technicianId: string;
    technicianName: string;
    status: AssignmentStatus;
    notes?: string;
    assignedAt: Date;
}
export declare class SupervisorTicketResponse {
    id: string;
    title: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category?: string;
    propertyId: string;
    propertyName: string;
    unitNumber?: string;
    floor?: string;
    area?: string;
    creatorId: string;
    creatorName: string;
    assigneeId?: string;
    assigneeName?: string;
    supervisorId: string;
    supervisorName: string;
    currentAssignment?: TicketAssignmentResponse;
    mediaFiles: MediaFileResponse[];
    createdAt: Date;
    updatedAt: Date;
}
export declare class SupervisorTicketListResponse {
    tickets: SupervisorTicketResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
