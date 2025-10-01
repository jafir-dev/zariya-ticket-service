import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
export declare class TechnicianTicketQueryDto {
    page?: number;
    limit?: number;
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: string;
    propertyId?: string;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}
export declare class TechnicianTicketResponse {
    id: string;
    title: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category?: string;
    creator: {
        id: string;
        name: string;
        email: string;
    };
    property: {
        id: string;
        name: string;
        unitNumber?: string;
        floor?: string;
        area?: string;
    };
    supervisor: {
        id: string;
        name: string;
        email: string;
    };
    assignment?: {
        id: string;
        assignedAt: Date;
        status: string;
        notes?: string;
    };
    mediaFilesCount: number;
    createdAt: Date;
    updatedAt: Date;
}
export declare class TechnicianTicketListResponse {
    tickets: TechnicianTicketResponse[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
}
