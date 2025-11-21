import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VendorProfileService } from './vendor-profile.service';
import { DocumentService } from './document.service';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Vendor } from '../../database/vendor/entities/vendor.entity';
import { VendorDocument } from '../../database/vendor/entities/vendor-document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AavakUser, Vendor, VendorDocument])],
  providers: [VendorProfileService, DocumentService],
  exports: [VendorProfileService, DocumentService],
})
export class VendorProfileModule {}
