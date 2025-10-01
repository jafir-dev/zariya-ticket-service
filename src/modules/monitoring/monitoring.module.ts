import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';

import { TicketAssignment } from '../../entities/assignment.entity';
import { VendorProfile } from '../../entities/vendor-profile.entity';

import { VendorMetricsService } from '../../monitoring/vendor-metrics.service';
import { VendorAlertService } from '../../monitoring/vendor-alert.service';
import { VendorPerformanceTrackerService } from '../../monitoring/vendor-performance-tracker.service';
import { VendorMonitoringController } from '../../controllers/vendor-monitoring.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([TicketAssignment, VendorProfile]),
    ScheduleModule.forRoot(),
  ],
  controllers: [VendorMonitoringController],
  providers: [
    VendorMetricsService,
    VendorAlertService,
    VendorPerformanceTrackerService,
  ],
  exports: [
    VendorMetricsService,
    VendorAlertService,
    VendorPerformanceTrackerService,
  ],
})
export class MonitoringModule {}