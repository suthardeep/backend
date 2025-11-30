import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';

// Controllers
import { AuthController } from './controllers/auth.controller';

// Services
import { AuthService } from './services/auth.service';
import { AuthProfileService } from './services/auth-profile.service';

// Entities
import { OtpVerification } from './entities/otp-verification.entity';
import { AavakUser } from './entities/aavak-user.entity';

// Import SSO Client Service from common module
import { SsoClientService } from '../../../common/src/services/sso-client.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule, // For SSO client
    TypeOrmModule.forFeature([OtpVerification, AavakUser]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthProfileService,
    SsoClientService, // Add SSO client service
  ],
  exports: [AuthService, AuthProfileService],
})
export class AuthModule {}
