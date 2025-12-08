// apps/media/src/media.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { MediaFile } from './entities/media.entity';
import { TestTable } from './entities/test.entity';
import { MediaService } from './services/media.service';
import { S3Service } from './services/s3.service';
import { MediaController } from './controllers/media.controller';
import { CommonModule } from '../../../common/src/common.module';
import { UserContextService } from '../../../common/src/services/user-context.service';
// Import entities needed by UserContextService
import { Vendor } from '../../../apps/vendor-service/src/entities/vendor.entity';
import { Customer } from '../../../apps/customer-service/src/entities/customer.entity';
import { AdminUser } from '../../../apps/admin-service/src/entities/admin-user.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forFeature([
      MediaFile,
      Vendor,
      Customer,
      AdminUser,
      TestTable,
    ]),
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
    CommonModule,
  ],
  controllers: [MediaController],
  providers: [MediaService, S3Service, UserContextService],
  exports: [MediaService],
})
export class MediaModule {}
