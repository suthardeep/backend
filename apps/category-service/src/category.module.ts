import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { CategoryController } from './controllers/category.controller';

// Services
import { CategoryService } from './services/category.service';

// Entities
import { Category } from './entities/category.entity';
import { CategoryConfig } from './entities/category-config.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Category, CategoryConfig]),
    CommonModule,
  ],
  controllers: [CategoryController],
  providers: [CategoryService],
  exports: [CategoryService],
})
export class CategoryModule {}
