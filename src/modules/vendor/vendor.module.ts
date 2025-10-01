import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VendorRatingService } from '../../services/vendor-rating.service';
import { VendorRatingController } from '../../controllers/vendor-rating.controller';
import { VendorPaymentService } from '../../services/vendor-payment.service';
import { VendorPaymentController } from '../../controllers/vendor-payment.controller';
import { VendorMobileService } from '../../services/vendor-mobile.service';
import { VendorMobileController } from '../../controllers/vendor-mobile.controller';
import { VendorProfile } from '../../entities/vendor-profile.entity';
import { VendorRating, VendorRatingFlag } from '../../entities/vendor-rating.entity';
import { TicketAssignment } from '../../entities/assignment.entity';
import { Invoice } from '../../entities/invoice.entity';
import { User } from '../../entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VendorProfile,
      VendorRating,
      VendorRatingFlag,
      TicketAssignment,
      Invoice,
      User,
    ]),
  ],
  controllers: [
    VendorRatingController,
    VendorPaymentController,
    VendorMobileController,
  ],
  providers: [
    VendorRatingService,
    VendorPaymentService,
    VendorMobileService,
  ],
  exports: [
    VendorRatingService,
    VendorPaymentService,
    VendorMobileService,
  ],
})
export class VendorModule {}