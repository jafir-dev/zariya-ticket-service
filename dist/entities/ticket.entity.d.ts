import { MediaFile } from './media-file.entity';
import { User } from './user.entity';
import { TicketAssignment } from './assignment.entity';
import { Quote } from './quote.entity';
import { MaterialRequest } from './material-request.entity';
import { Invoice } from './invoice.entity';
export declare enum TicketStatus {
    NEW = "NEW",
    ASSIGNED = "ASSIGNED",
    IN_PROGRESS = "IN_PROGRESS",
    PENDING_QUOTE_APPROVAL = "PENDING_QUOTE_APPROVAL",
    QUOTE_APPROVED = "QUOTE_APPROVED",
    QUOTE_DECLINED = "QUOTE_DECLINED",
    QUOTE_EXPIRED = "QUOTE_EXPIRED",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED"
}
export declare enum TicketPriority {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    URGENT = "URGENT"
}
export declare class Ticket {
    id: string;
    title: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category?: string;
    creatorId: string;
    creator: User;
    assigneeId?: string;
    assignee?: User;
    supervisorId: string;
    supervisor: User;
    propertyId: string;
    propertyName: string;
    unitNumber?: string;
    floor?: string;
    area?: string;
    completionOtp?: string;
    mediaFiles: MediaFile[];
    assignments: TicketAssignment[];
    quotes: Quote[];
    materialRequests: MaterialRequest[];
    invoices: Invoice[];
    createdAt: Date;
    updatedAt: Date;
}
