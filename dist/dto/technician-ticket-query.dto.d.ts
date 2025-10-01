import { TicketStatus, TicketPriority } from '../../entities/ticket.entity';
export declare class TechnicianTicketQueryDto {
    status?: TicketStatus;
    priority?: TicketPriority;
    propertyId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}
