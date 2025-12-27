import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { VendorProfileController } from './controllers/vendor-profile.controller';
import { EmailOtpController } from './controllers/email-otp.controller';
import { VendorAuthController } from './controllers/vendor-auth.controller';
import { VendorPublicController } from './controllers/vendor-public.controller';
import { VendorAdminController } from './controllers/vendor-admin.controller';

// Services
import { VendorProfileService } from './services/vendor-profile.service';
import { EmailOtpService } from './services/email-otp.service';
import { VendorAuthService } from './services/vendor-auth.service';

// Entities
import { Vendor } from './entities/vendor.entity';
import { VendorDetails } from './entities/vendor-details.entity';
import { EmailOtpVerification } from './entities/email-otp-verification.entity';
import { VendorBrand } from './entities/vendor-brand.entity';
import { VendorBrandCategory } from './entities/vendor-brand-category.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([
      Vendor,
      VendorDetails,
      EmailOtpVerification,
      VendorBrand,
      VendorBrandCategory,
    ]),
    CommonModule,
    // RabbitMQ Client
    ClientsModule.register([
      {
        name: 'CATEGORY_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [
            process.env.RABBITMQ_URL || 'amqp://aavak:aavak123@localhost:5672',
          ],
          queue: 'category_rpc_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  controllers: [
    VendorProfileController,
    EmailOtpController,
    VendorAuthController,
    VendorPublicController,
    VendorAdminController,
  ],
  providers: [VendorProfileService, EmailOtpService, VendorAuthService],
  exports: [VendorProfileService],
})
export class VendorModule {}
