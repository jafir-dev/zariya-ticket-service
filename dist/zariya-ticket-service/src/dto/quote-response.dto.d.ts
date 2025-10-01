import { QuoteStatus } from '../entities/quote.entity';
export declare class QuoteResponse {
    id: string;
    ticketId: string;
    laborCost: number;
    materialCost: number;
    totalCost: number;
    description: string;
    status: QuoteStatus;
    createdAt: Date;
    approvedAt?: Date;
    approvedBy?: string;
    expiresAt?: Date;
    updatedAt: Date;
}
