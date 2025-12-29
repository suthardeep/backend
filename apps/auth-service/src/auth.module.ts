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
import { LoginHistory } from './entities/login-history.entity';
import { AavakUser } from '../../../common/src/entities';
import { Customer } from '../../customer-service/src/entities/customer.entity';

// Import Common Module
import { CommonModule } from '../../../common/src/common.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([
      OtpVerification,
      AavakUser,
      LoginHistory,
      Customer,
    ]),
    CommonModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthProfileService],
  exports: [AuthService, AuthProfileService],
})
export class AuthModule {}
