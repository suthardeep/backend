import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { CommonModule } from '../../../common/src/common.module';
import { MediaModule } from '../../../apps/media/src/media.module';

// Controllers
import { VendorProfileController } from './controllers/vendor-profile.controller';
import { VendorStaffAuthController } from './controllers/vendor-staff-auth.controller';
import { VendorAdminController } from './controllers/vendor-admin.controller';

// Services
import { VendorProfileService } from './services/vendor-profile.service';
import { VendorStaffAuthService } from './services/vendor-staff-auth.service';
import { DocumentService } from './services/document.service';
import { VendorService } from './services/vendor.service';
import { VendorAdminService } from './services/vendor-admin.service';

// Entities
import { Vendor } from './entities/vendor.entity';
import { VendorDetails } from './entities/vendor-details.entity';
import { VendorStaff } from './entities/vendor-staff.entity';
import { VendorDocument } from './entities/vendor-document.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule, // For SSO client
    TypeOrmModule.forFeature([
      Vendor,
      VendorDetails,
      VendorStaff,
      VendorDocument,
    ]),
    CommonModule, // Provides CustomJwtService and SsoClientService
    MediaModule, // Provides MediaService for document validation
  ],
  controllers: [
    VendorProfileController,
    VendorStaffAuthController,
    VendorAdminController,
  ],
  providers: [
    VendorProfileService,
    VendorStaffAuthService,
    DocumentService,
    VendorService,
    VendorAdminService,
  ],
  exports: [VendorProfileService, VendorStaffAuthService, VendorAdminService],
})
export class VendorModule {}
