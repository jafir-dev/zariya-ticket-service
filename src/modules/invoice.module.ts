import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvoiceService } from '../services/invoice.service';
import { PdfGenerationService } from '../services/pdf-generation.service';
import { InvoiceRetryService } from '../services/invoice-retry.service';
import { InvoiceMonitoringService } from '../services/invoice-monitoring.service';
import { InvoiceController } from '../controllers/invoice.controller';
import { TenantPreferenceController } from '../controllers/tenant-preference.controller';
import { Invoice } from '../entities/invoice.entity';
import { Receipt } from '../entities/receipt.entity';
import { Ticket } from '../entities/ticket.entity';
import { Quote } from '../entities/quote.entity';
import { User } from '../entities/user.entity';
import { TenantPreference } from '../entities/tenant-preference.entity';
import { TicketCompletionListener } from '../services/ticket-completion.listener';
import { TenantPreferenceService } from '../services/tenant-preference.service';
import { EnhancedNotificationService } from '../services/enhanced-notification.service';
// import { NotificationModule } from './notification.module'; // TODO: Create NotificationModule
import { EventEmitterModule } from '@nestjs/event-emitter';
import { forwardRef } from '@nestjs/common';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invoice, Receipt, Ticket, Quote, User, TenantPreference]),
    // forwardRef(() => NotificationModule), // TODO: Create NotificationModule
    EventEmitterModule.forRoot(),
  ],
  controllers: [InvoiceController, TenantPreferenceController],
  providers: [InvoiceService, PdfGenerationService, InvoiceMonitoringService, TicketCompletionListener, InvoiceRetryService, TenantPreferenceService, EnhancedNotificationService],
  exports: [InvoiceService, PdfGenerationService],
})
export class InvoiceModule {}