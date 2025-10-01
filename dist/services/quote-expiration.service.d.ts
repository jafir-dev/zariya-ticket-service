import { Repository } from 'typeorm';
import { Quote } from '../entities/quote.entity';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
export declare class QuoteExpirationService {
    private readonly quoteRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly httpService;
    private readonly configService;
    private readonly logger;
    constructor(quoteRepository: Repository<Quote>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>, httpService: HttpService, configService: ConfigService);
    handleQuoteExpiration(): Promise<void>;
    findExpiredQuotes(): Promise<Quote[]>;
    processExpiredQuote(quote: Quote): Promise<void>;
    private sendExpirationNotifications;
    checkQuoteExpiration(quoteId: string): Promise<boolean>;
    setQuoteExpiration(quoteId: string, daysUntilExpiration?: number): Promise<void>;
}
