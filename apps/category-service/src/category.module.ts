import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { CategoryController } from './controllers/category.controller';

// Services
import { CategoryService } from './services/category.service';
import { PricingTierService } from './services/pricing-tier.service';

// Entities
import { Category } from './entities/category.entity';
import { CategoryConfig } from './entities/category-config.entity';
import { PricingTier } from './entities/pricing-tier.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Category, CategoryConfig, PricingTier]),
    CommonModule,
  ],
  controllers: [CategoryController],
  providers: [CategoryService, PricingTierService],
  exports: [CategoryService],
})
export class CategoryModule { }
