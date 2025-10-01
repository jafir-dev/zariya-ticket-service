import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
// import { MailerModule } from '@nestjs-modules/mailer'; // TODO: Install @nestjs-modules/mailer
// import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter'; // TODO: Install @nestjs-modules/mailer
import { EventEmitterModule } from '@nestjs/event-emitter';
import { QuoteModule } from '../quote/quote.module';
import { SupervisorGuard } from '../../guards/supervisor.guard';
import { TechnicianGuard } from '../../guards/technician.guard';

import { TicketController } from '../../controllers/ticket.controller';
import { TicketService } from '../../services/ticket.service';
import { OtpService } from '../../services/otp.service';
import { MaterialRequestService } from '../../services/material-request.service';
import { NotificationService } from '../../services/notification.service';
import { Ticket } from '../../entities/ticket.entity';
import { MediaFile } from '../../entities/media-file.entity';
import { User } from '../../entities/user.entity';
import { TicketAssignment } from '../../entities/assignment.entity';
import { Quote } from '../../entities/quote.entity';
import { MaterialRequest } from '../../entities/material-request.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ticket, MediaFile, User, TicketAssignment, Quote, MaterialRequest]),
    ConfigModule,
    QuoteModule,
    EventEmitterModule.forRoot(),
    // MailerModule.forRootAsync({
    //   imports: [ConfigModule],
    //   useFactory: async (configService: ConfigService) => ({
    //     transport: {
    //       host: configService.get<string>('SMTP_HOST'),
    //       port: configService.get<number>('SMTP_PORT', 587),
    //       secure: configService.get<boolean>('SMTP_SECURE', false),
    //       auth: {
    //         user: configService.get<string>('SMTP_USER'),
    //         pass: configService.get<string>('SMTP_PASS'),
    //       },
    //     },
    //     defaults: {
    //       from: `"Zariya Facility Management" <${configService.get<string>('SMTP_FROM')}>`,
    //     },
    //     template: {
    //       dir: __dirname + '/../../templates',
    //       adapter: new HandlebarsAdapter(),
    //       options: {
    //         strict: true,
    //       },
    //     },
    //   }),
    //   inject: [ConfigService],
    // }), // TODO: Install @nestjs-modules/mailer
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get('JWT_EXPIRES_IN', '1d'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [TicketController],
  providers: [TicketService, OtpService, MaterialRequestService, NotificationService, SupervisorGuard, TechnicianGuard],
  exports: [TicketService, OtpService, MaterialRequestService],
})
export class TicketModule {}