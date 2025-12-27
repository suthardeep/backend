import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../../../common/src/common.module';

// Entities
import { Section } from './entities/section.entity';
import { Banner } from './entities/banner.entity';
import { Homepage } from './entities/homepage.entity';

// Controllers
import { SectionController } from './controllers/section.controller';
import { BannerController } from './controllers/banner.controller';
import { HomepageController } from './controllers/homepage.controller';

// Services
import { SectionService } from './services/section.service';
import { BannerService } from './services/banner.service';
import { HomepageService } from './services/homepage.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Section, Banner, Homepage]),
    CommonModule,
  ],
  controllers: [SectionController, BannerController, HomepageController],
  providers: [SectionService, BannerService, HomepageService],
  exports: [SectionService, BannerService, HomepageService],
})
export class CmsModule {}
