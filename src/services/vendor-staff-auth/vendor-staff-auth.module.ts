import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { VendorStaff } from '../../database/vendor/entities/vendor-staff.entity';
import { Vendor } from '../../database/vendor/entities/vendor.entity';
import { VendorStaffAuthService } from './vendor-staff-auth.service';
import { VendorStaffAuthController } from './vendor-staff-auth.controller';
import { CustomJwtService } from '../../common/auth/jwt.service';
import { JwtStrategy } from '../../common/strategies/jwt.strategy';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([VendorStaff, Vendor]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'aavak-secret-key-change-in-production',
      signOptions: { expiresIn: '1h' },
    }),
    AuthModule,
  ],
  controllers: [VendorStaffAuthController],
  providers: [VendorStaffAuthService, CustomJwtService, JwtStrategy],
  exports: [VendorStaffAuthService],
})
export class VendorStaffAuthModule {}
