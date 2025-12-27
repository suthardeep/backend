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
import { AavakUser } from '../../../common/src/entities';

// Import Common Module
import { CommonModule } from '../../../common/src/common.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([OtpVerification, AavakUser]),
    CommonModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthProfileService],
  exports: [AuthService, AuthProfileService],
})
export class AuthModule {}
