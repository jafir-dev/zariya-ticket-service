import { TicketStatus } from '../entities/ticket.entity';
import { QuoteStatus } from '../entities/quote.entity';
export declare class QuoteDecisionResponse {
    success: boolean;
    ticketId: string;
    newStatus: TicketStatus;
    quoteStatus: QuoteStatus;
    updatedAt: Date;
    notificationsSent: string[];
    performanceMetrics?: {
        totalTime: number;
        validationTime: number;
        updateTime: number;
        notificationTime: number;
    };
}
