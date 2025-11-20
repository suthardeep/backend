import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VendorProfileService } from './vendor-profile.service';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Vendor } from '../../database/vendor/entities/vendor.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AavakUser, Vendor])],
  providers: [VendorProfileService],
  exports: [VendorProfileService],
})
export class VendorProfileModule {}
