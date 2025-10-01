import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssignmentController } from '../../controllers/assignment.controller';
import { AssignmentService } from '../../services/assignment.service';
import { VendorNotificationService } from '../../services/vendor-notification.service';
import { TicketAssignment } from '../../entities/assignment.entity';
import { Ticket } from '../../entities/ticket.entity';
import { User } from '../../entities/user.entity';
import { UserModule } from '../../../../zariya-user-service/src/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TicketAssignment, Ticket, User]),
    UserModule,
  ],
  controllers: [AssignmentController],
  providers: [AssignmentService, VendorNotificationService],
  exports: [AssignmentService],
})
export class AssignmentModule {}