import { Ticket } from './ticket.entity';
import { User } from './user.entity';
export declare enum MaterialRequestStatus {
    REQUESTED = "REQUESTED",
    ACKNOWLEDGED = "ACKNOWLEDGED",
    ORDERED = "ORDERED",
    MATERIALS_READY = "MATERIALS_READY",
    CANCELLED = "CANCELLED"
}
export declare class MaterialRequest {
    id: string;
    ticketId: string;
    ticket: Ticket;
    requestedBy: string;
    requester: User;
    title: string;
    description?: string;
    quantity: number;
    unit: string;
    unitPrice?: number;
    totalCost?: number;
    status: MaterialRequestStatus;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}
