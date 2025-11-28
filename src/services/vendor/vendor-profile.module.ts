import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VendorProfileService } from './vendor-profile.service';
import { DocumentService } from './document.service';
import { Vendor } from '../../database/vendor/entities/vendor.entity';
import { VendorDocument } from '../../database/vendor/entities/vendor-document.entity';
import { SsoClientService } from '../sso/sso-client.service';

@Module({
  imports: [TypeOrmModule.forFeature([Vendor, VendorDocument])],
  providers: [VendorProfileService, DocumentService, SsoClientService],
  exports: [VendorProfileService, DocumentService],
})
export class VendorProfileModule {}
