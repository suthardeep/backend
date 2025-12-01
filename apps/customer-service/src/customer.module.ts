import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';

// Controllers
import { CustomerProfileController } from './controllers/customer-profile.controller';

// Services
import { CustomerService } from './services/customer.service';

// Entities
import { Customer } from './entities/customer.entity';
import { AavakUser } from './entities/aavak-user.entity';

// Import Common Module
import { CommonModule } from '../../../common/src/common.module';

// Import SSO Client Service from common module
import { SsoClientService } from '../../../common/src/services/sso-client.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([Customer, AavakUser]),
    CommonModule,
  ],
  controllers: [CustomerProfileController],
  providers: [CustomerService, SsoClientService],
  exports: [CustomerService],
})
export class CustomerModule {}
