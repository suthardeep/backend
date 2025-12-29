import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

import { CommonModule } from '../../../common/src/common.module';
import { Category } from './entities/category.entity';
import { CategoryConfig } from './entities/category-config.entity';
import { PricingTier } from './entities/pricing-tier.entity';

import {
  CategoryController,
  CategoryRpcController,
} from './controllers/category.controller';
import { PricingTierController } from './controllers/pricing-tier.controller';

import { CategoryService } from './services/category.service';
import { PricingTierService } from './services/pricing-tier.service';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Category, CategoryConfig, PricingTier]),
    CommonModule,
  ],
  controllers: [
    PricingTierController, // Must be before CategoryController (more specific route)
    CategoryController,
    CategoryRpcController,
  ],
  providers: [CategoryService, PricingTierService],
  exports: [CategoryService, PricingTierService],
})
export class CategoryModule {}
