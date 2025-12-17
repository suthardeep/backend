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
import { UserContextService } from '../../../common/src/services/user-context.service';
// Keeping VendorModule - needed for VendorAdminService (monolith pattern)
import { VendorModule } from '../../../apps/vendor-service/src/vendor.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forFeature([MediaFile, TestTable]),
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
    // Keep VendorModule - MediaService uses VendorAdminService for vendor names
    // TODO: When splitting to microservices, replace with HTTP calls
    VendorModule,
  ],
  controllers: [MediaController],
  providers: [MediaService, S3Service, UserContextService],
  exports: [MediaService],
})
export class MediaModule {}
