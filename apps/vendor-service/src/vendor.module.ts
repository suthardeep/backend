import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { VendorProfileController } from './controllers/vendor-profile.controller';
import { EmailOtpController } from './controllers/email-otp.controller';
import { VendorAdminController } from './controllers/vendor-admin.controller';

// Services
import { VendorProfileService } from './services/vendor-profile.service';
import { DocumentService } from './services/document.service';
import { VendorService } from './services/vendor.service';
import { EmailOtpService } from './services/email-otp.service';
import { VendorAdminService } from './services/vendor-admin.service';

// Entities
import { Vendor } from './entities/vendor.entity';
import { VendorDetails } from './entities/vendor-details.entity';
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
  ],
  controllers: [
    VendorProfileController,
    EmailOtpController,
    VendorAdminController,
  ],
  providers: [
    VendorProfileService,
    VendorAdminService,
    DocumentService,
    VendorService,
    EmailOtpService,
  ],
  exports: [VendorProfileService, VendorAdminService],
})
export class VendorModule {}
