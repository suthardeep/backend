// apps/media/src/media.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { MediaFile } from './entities/media.entity';
import { MediaService } from './services/media.service';
import { S3Service } from './services/s3.service';
import { MediaController } from './controllers/media.controller';
import { CommonModule } from '../../../common/src/common.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, 
    }),
    TypeOrmModule.forFeature([MediaFile]),
    CommonModule,
  ],
  controllers: [MediaController],
  providers: [MediaService, S3Service],
  exports: [MediaService],
})
export class MediaModule {}
