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

// Import SSO Client Service from common module
import { SsoClientService } from '../../../common/src/services/sso-client.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule, // For SSO client
    TypeOrmModule.forFeature([Customer, AavakUser]),
  ],
  controllers: [CustomerProfileController],
  providers: [
    CustomerService,
    SsoClientService, // Add SSO client service
  ],
  exports: [CustomerService],
})
export class CustomerModule {}
