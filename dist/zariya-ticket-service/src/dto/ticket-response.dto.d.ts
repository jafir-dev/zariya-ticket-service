import { TicketStatus, TicketPriority } from '../entities/ticket.entity';
export declare class TicketLocationResponse {
    propertyId: string;
    propertyName: string;
    unitNumber?: string;
    floor?: string;
    area?: string;
}
export declare class MediaFileResponse {
    id: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    category: string;
    createdAt: Date;
}
export declare class UserSummaryResponse {
    id: string;
    email: string;
    fullName: string;
    role: string;
}
export declare class TicketResponse {
    id: string;
    title: string;
    description: string;
    status: TicketStatus;
    priority: TicketPriority;
    category?: string;
    location: TicketLocationResponse;
    creator: UserSummaryResponse;
    assignee?: UserSummaryResponse;
    supervisor: UserSummaryResponse;
    mediaFiles: MediaFileResponse[];
    createdAt: Date;
    updatedAt: Date;
}
