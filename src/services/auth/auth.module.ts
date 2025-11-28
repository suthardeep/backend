import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { SsoClientService } from '../sso/sso-client.service';
import { AuthProfileService } from './auth-profile.service';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { OtpVerification } from '../../database/auth/entities/otp-verification.entity';
import { SsoJwtStrategy } from '../../common/strategies/sso-jwt.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([AavakUser, OtpVerification])],
  providers: [
    AuthService,
    SsoClientService,
    AuthProfileService,
    SsoJwtStrategy,
  ],
  exports: [AuthService, SsoClientService, AuthProfileService, SsoJwtStrategy],
})
export class AuthModule {}
