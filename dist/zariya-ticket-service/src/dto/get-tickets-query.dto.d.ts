import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
export declare class GetTicketsQueryDto {
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: string;
    propertyId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}
