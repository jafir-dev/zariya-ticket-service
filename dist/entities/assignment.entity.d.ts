import { Ticket } from './ticket.entity';
import { User } from './user.entity';
export declare enum AssignmentStatus {
    PENDING = "PENDING",
    ACCEPTED = "ACCEPTED",
    DECLINED = "DECLINED"
}
export declare class TicketAssignment {
    id: string;
    ticketId: string;
    ticket: Ticket;
    supervisorId: string;
    supervisor: User;
    technicianId: string;
    technician: User;
    status: AssignmentStatus;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
