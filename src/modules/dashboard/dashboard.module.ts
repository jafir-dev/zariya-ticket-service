import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
// import { CacheModule } from '@nestjs/cache-manager'; // TODO: Install @nestjs/cache-manager
import { DashboardController } from '../../controllers/dashboard.controller';
import { DashboardService } from '../../services/dashboard.service';
import { Ticket } from '../../entities/ticket.entity';
import { User } from '../../entities/user.entity';
import { Quote } from '../../entities/quote.entity';
import { Invoice } from '../../entities/invoice.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ticket, User, Quote, Invoice]),
    // CacheModule.register(), // TODO: Install @nestjs/cache-manager
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}