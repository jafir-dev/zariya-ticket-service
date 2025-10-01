import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { QuoteResponse } from '../dto/quote-response.dto';
import { CreateQuoteRequest } from '../dto/create-quote.dto';
import { ApproveQuoteRequest } from '../dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../dto/decline-quote.dto';
import { QuoteDecisionResponse } from '../dto/quote-decision-response.dto';
export declare class QuoteService {
    private readonly quoteRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    constructor(quoteRepository: Repository<Quote>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>);
    createQuote(ticketId: string, request: CreateQuoteRequest, supervisorId: string): Promise<QuoteResponse>;
    getQuote(ticketId: string, userId: string): Promise<QuoteResponse>;
    getQuoteByTicketId(ticketId: string): Promise<Quote | null>;
    approveQuote(ticketId: string, request: ApproveQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse>;
    declineQuote(ticketId: string, request: DeclineQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse>;
    private sendDecisionNotifications;
    private mapToResponse;
}
