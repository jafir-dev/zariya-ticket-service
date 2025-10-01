import { HttpService } from '@nestjs/axios';
import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { ApproveQuoteRequest } from '../dto/approve-quote.dto';
import { DeclineQuoteRequest } from '../dto/decline-quote.dto';
import { QuoteDecisionResponse } from '../dto/quote-decision-response.dto';
import { ConfigService } from '@nestjs/config';
export declare class QuoteDecisionService {
    private readonly quoteRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly httpService;
    private readonly configService;
    private readonly logger;
    constructor(quoteRepository: Repository<Quote>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>, httpService: HttpService, configService: ConfigService);
    approveQuote(ticketId: string, request: ApproveQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse>;
    declineQuote(ticketId: string, request: DeclineQuoteRequest, tenantId: string): Promise<QuoteDecisionResponse>;
    private makeQuoteDecision;
    private sendDecisionNotifications;
}
