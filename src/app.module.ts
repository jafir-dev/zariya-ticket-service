import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';

import { TicketModule } from './modules/ticket/ticket.module';
import { AssignmentModule } from './modules/assignment/assignment.module';
import { HealthModule } from './modules/health/health.module';
import { QuoteModule } from './modules/quote/quote.module';
import { ProcurementModule } from './modules/procurement/procurement.module';
import { InvoiceModule } from './modules/invoice.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { VendorModule } from './modules/vendor/vendor.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ttl: parseInt(configService.get('RATE_LIMIT_WINDOW', '60000')),
        limit: parseInt(configService.get('RATE_LIMIT_MAX_REQUESTS', '100')),
      }),
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('DB_HOST', 'localhost'),
        port: parseInt(configService.get('DB_PORT', '3306')),
        username: configService.get('DB_USER', 'root'),
        password: configService.get('DB_PASSWORD', ''),
        database: configService.get('DB_NAME', 'zariya_tickets'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        migrationsTableName: 'migrations',
        synchronize: false, // Use migrations in production
        logging: process.env.NODE_ENV === 'development',
      }),
    }),

    // Scheduling for cleanup jobs
    ScheduleModule.forRoot(),

    // Feature modules
    TicketModule,
    AssignmentModule,
    HealthModule,
    QuoteModule,
    ProcurementModule,
    InvoiceModule,
    DashboardModule,
    MonitoringModule,
    VendorModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}