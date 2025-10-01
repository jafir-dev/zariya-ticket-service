import { QuoteExpirationService } from '../services/quote-expiration.service';
import { SetExpirationDto } from '../dto/set-expiration.dto';
export declare class QuoteExpirationController {
    private readonly quoteExpirationService;
    constructor(quoteExpirationService: QuoteExpirationService);
    setQuoteExpiration(quoteId: string, setExpirationDto: SetExpirationDto): Promise<{
        message: string;
        expiresAt: Date;
    }>;
    checkQuoteExpiration(quoteId: string): Promise<{
        expired: boolean;
        expiresAt?: Date;
    }>;
    triggerExpirationCheck(): Promise<{
        message: string;
        processedCount: number;
    }>;
}
