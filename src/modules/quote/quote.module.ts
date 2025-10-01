import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';

import { QuoteService } from '../../services/quote.service';
import { QuoteDecisionService } from '../../services/quote-decision.service';
import { QuoteExpirationService } from '../../services/quote-expiration.service';
import { QuoteExpirationController } from '../../controllers/quote-expiration.controller';
import { Quote } from '../../entities/quote.entity';
import { Ticket } from '../../entities/ticket.entity';
import { User } from '../../entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Quote, Ticket, User]),
    HttpModule,
    ConfigModule,
  ],
  providers: [QuoteService, QuoteDecisionService, QuoteExpirationService],
  controllers: [QuoteExpirationController],
  exports: [QuoteService, QuoteDecisionService, QuoteExpirationService],
})
export class QuoteModule {}