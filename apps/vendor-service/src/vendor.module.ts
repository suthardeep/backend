import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { CommonModule } from '../../../common/src/common.module';
import { MediaModule } from '../../../apps/media/src/media.module';

// Controllers
import { VendorProfileController } from './controllers/vendor-profile.controller';
import { VendorStaffAuthController } from './controllers/vendor-staff-auth.controller';
import { EmailOtpController } from './controllers/email-otp.controller';

// Services
import { VendorProfileService } from './services/vendor-profile.service';
import { VendorStaffAuthService } from './services/vendor-staff-auth.service';
import { DocumentService } from './services/document.service';
import { VendorService } from './services/vendor.service';
import { EmailOtpService } from './services/email-otp.service';

// Entities
import { Vendor } from './entities/vendor.entity';
import { VendorDetails } from './entities/vendor-details.entity';
import { VendorStaff } from './entities/vendor-staff.entity';
import { VendorDocument } from './entities/vendor-document.entity';
import { EmailOtpVerification } from './entities/email-otp-verification.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([
      Vendor,
      VendorDetails,
      VendorDocument,
      EmailOtpVerification,
    ]),
    CommonModule,
    MediaModule,
  ],
  controllers: [VendorProfileController, EmailOtpController],
  providers: [
    VendorProfileService,

    DocumentService,
    VendorService,
    EmailOtpService,
  ],
  exports: [VendorProfileService],
})
export class VendorModule {}
