import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialRequest } from '../../entities/material-request.entity';
import { User } from '../../entities/user.entity';
import { Ticket } from '../../entities/ticket.entity';
import { MaterialRequestService } from '../../services/material-request.service';
import { NotificationService } from '../../services/notification.service';
import { ProcurementController } from '../../controllers/procurement.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([MaterialRequest, User, Ticket]),
  ],
  controllers: [ProcurementController],
  providers: [MaterialRequestService, NotificationService],
  exports: [MaterialRequestService],
})
export class ProcurementModule {}