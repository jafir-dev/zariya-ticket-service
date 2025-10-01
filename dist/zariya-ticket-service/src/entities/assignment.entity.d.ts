import { Ticket } from './ticket.entity';
import { User } from './user.entity';
export declare enum AssignmentStatus {
    PENDING = "PENDING",
    ACCEPTED = "ACCEPTED",
    DECLINED = "DECLINED",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    VENDOR_ASSIGNED = "VENDOR_ASSIGNED",
    VENDOR_IN_PROGRESS = "VENDOR_IN_PROGRESS",
    VENDOR_COMPLETED = "VENDOR_COMPLETED"
}
export declare class TicketAssignment {
    id: string;
    ticketId: string;
    ticket: Ticket;
    supervisorId: string;
    supervisor: User;
    technicianId?: string;
    technician?: User;
    vendorId?: string;
    vendor?: User;
    status: AssignmentStatus;
    notes?: string;
    expectedCompletionDate?: Date;
    quotedPrice?: number;
    assignmentType: 'TECHNICIAN' | 'VENDOR';
    createdAt: Date;
    updatedAt: Date;
}
