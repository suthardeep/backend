import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { KeycloakService } from './keycloak.service';
import { AuthProfileService } from './auth-profile.service';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { OtpVerification } from '../../database/auth/entities/otp-verification.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AavakUser, OtpVerification])],
  providers: [AuthService, KeycloakService, AuthProfileService],
  exports: [AuthService, KeycloakService, AuthProfileService],
})
export class AuthModule {}
