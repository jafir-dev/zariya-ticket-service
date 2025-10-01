import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
export declare class UpdateTicketDto {
    title?: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: string;
    assigneeId?: string;
    completionOtp?: string;
}
