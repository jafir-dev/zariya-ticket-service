import { Ticket } from './ticket.entity';
export declare enum MediaCategory {
    ISSUE_PHOTO = "ISSUE_PHOTO",
    ISSUE_VIDEO = "ISSUE_VIDEO",
    BEFORE_PHOTO = "BEFORE_PHOTO",
    AFTER_PHOTO = "AFTER_PHOTO",
    BEFORE_VIDEO = "BEFORE_VIDEO",
    AFTER_VIDEO = "AFTER_VIDEO",
    DOCUMENT = "DOCUMENT"
}
export declare class MediaFile {
    id: string;
    originalFilename: string;
    storagePath: string;
    mimeType: string;
    fileSize: number;
    category: MediaCategory;
    uploadedBy: string;
    ticketId?: string;
    metadata?: {
        width?: number;
        height?: number;
        duration?: number;
        thumbnail?: string;
    };
    ticket: Ticket;
    createdAt: Date;
}
