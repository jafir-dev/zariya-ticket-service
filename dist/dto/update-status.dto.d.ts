import { TicketStatus } from '../../entities/ticket.entity';
export declare class UpdateTicketStatusRequest {
    status: TicketStatus.IN_PROGRESS | TicketStatus.COMPLETED;
    completionNotes?: string;
    finalMediaFiles?: string[];
}
export declare class TicketStatusUpdateResponse {
    success: boolean;
    ticketId: string;
    newStatus: TicketStatus;
    updatedAt: Date;
    notificationsSent?: string[];
}
