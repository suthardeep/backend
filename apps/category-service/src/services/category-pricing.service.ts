import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../entities/category.entity';
import { CategoryConfig } from '../entities/category-config.entity';

@Injectable()
export class CategoryPricingService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(CategoryConfig)
    private categoryConfigRepository: Repository<CategoryConfig>,
  ) {}

  /**
   * Get pricing tier ID for a category (with inheritance from parent)
   */
  async getPricingTierForCategory(categoryId: string): Promise<string | null> {
    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // If it's a root category (level 0), get its config directly
    if (category.level === 0) {
      const config = await this.categoryConfigRepository.findOne({
        where: { categoryId: category.id },
      });
      return config?.pricingTierId || null;
    }

    // For subcategories, traverse up to find root category's pricing tier
    const rootCategoryId = await this.findRootCategoryId(category);

    if (!rootCategoryId) {
      return null;
    }

    const config = await this.categoryConfigRepository.findOne({
      where: { categoryId: rootCategoryId },
    });

    return config?.pricingTierId || null;
  }

  /**
   * Find root category ID by traversing up the tree
   */
  private async findRootCategoryId(category: Category): Promise<string | null> {
    let current = category;

    while (current.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: current.parentId },
      });

      if (!parent) break;

      if (parent.level === 0) {
        return parent.id;
      }

      current = parent;
    }

    return current.level === 0 ? current.id : null;
  }
}
