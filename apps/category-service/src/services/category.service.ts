import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource, IsNull } from 'typeorm';
import { Category } from '../entities/category.entity';
import { CategoryConfig } from '../entities/category-config.entity';
import { CreateCategoryTreeDto } from '../dto/create-category-tree.dto';
import { CategoryConfigDto } from '../dto/category-config.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { CategoryResponseDto } from '../dto/category-response.dto';
import { CategoryLevelToNumber } from '../dto/category-search.dto';

@Injectable()
export class CategoryService {
  private readonly logger = new Logger(CategoryService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(CategoryConfig)
    private readonly categoryConfigRepository: Repository<CategoryConfig>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  private async validateUniqueSlug(
    slug: string,
    parentId: string | null,
    excludeId?: string,
  ): Promise<void> {
    const query = this.categoryRepository.createQueryBuilder('cat');
    query.where('LOWER(cat.slug) = LOWER(:slug)', { slug });

    if (parentId === null) {
      query.andWhere('cat.parentId IS NULL');
    } else {
      query.andWhere('cat.parentId = :parentId', { parentId });
    }

    if (excludeId) {
      query.andWhere('cat.id != :excludeId', { excludeId });
    }

    const existing = await query.getOne();
    if (existing) {
      throw new ConflictException(
        `Category with slug "${slug}" already exists under this parent`,
      );
    }
  }

  private async buildFullPath(
    parentId: string | null,
    slug: string,
  ): Promise<{ fullPath: string; level: number }> {
    if (!parentId) {
      return { fullPath: slug, level: 0 };
    }

    const parent = await this.categoryRepository.findOne({
      where: { id: parentId },
    });

    if (!parent) {
      throw new NotFoundException('Parent category not found');
    }

    return {
      fullPath: `${parent.fullPath}/${slug}`,
      level: parent.level + 1,
    };
  }

  async createCategoryTree(
    dto: CreateCategoryTreeDto,
    adminId: string,
  ): Promise<CategoryResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Create main category
      const slug = this.generateSlug(dto.category.name);
      const mainCategory = queryRunner.manager.create(Category, {
        name: dto.category.name,
        slug,
        images: [dto.category.image],
        parentId: null,
        fullPath: slug,
        level: 0,
        createdByAdminId: adminId,
        isActive: true,
      });
      const savedMain = await queryRunner.manager.save(Category, mainCategory);

      // 2. Create sub categories
      for (const sub of dto.subCategories) {
        const subSlug = this.generateSlug(sub.name);
        const subCategory = queryRunner.manager.create(Category, {
          name: sub.name,
          slug: subSlug,
          images: [sub.image],
          parentId: savedMain.id,
          fullPath: `${savedMain.fullPath}/${subSlug}`,
          level: 1,
          createdByAdminId: adminId,
          isActive: true,
        });
        const savedSub = await queryRunner.manager.save(Category, subCategory);

        // 3. Create child categories
        if (sub.children) {
          for (const child of sub.children) {
            const childSlug = this.generateSlug(child.name);
            const childCategory = queryRunner.manager.create(Category, {
              name: child.name,
              slug: childSlug,
              images: [child.image],
              parentId: savedSub.id,
              fullPath: `${savedSub.fullPath}/${childSlug}`,
              level: 2,
              createdByAdminId: adminId,
              isActive: true,
            });
            await queryRunner.manager.save(Category, childCategory);
          }
        }
      }

      // 4. Create configuration
      const config = queryRunner.manager.create(CategoryConfig, {
        categoryId: savedMain.id,
        requiredVendorDocuments: dto.config.requiredVendorDocuments || null,
        mandatoryProductFields: dto.config.mandatoryProductFields || null,
        returnPolicy: dto.config.returnPolicy,
        returnReplacePeriodDays: dto.config.returnReplacePeriodDays || null,
        minPrice: dto.config.pricing.min,
        maxPrice: dto.config.pricing.max,
        pricingTierId: dto.config.pricing.tierId || null,
        localCharge: dto.config.charges.local,
        regionalCharge: dto.config.charges.regional,
        nationalCharge: dto.config.charges.national,
      });
      await queryRunner.manager.save(CategoryConfig, config);

      await queryRunner.commitTransaction();
      this.logger.log(`Category tree created: ${savedMain.id}`);
      return this.mapToResponseDto(savedMain);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Failed to create category tree', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getCategoryConfig(categoryId: string): Promise<CategoryConfigDto> {
    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.level !== 0) {
      throw new BadRequestException(
        'Configuration only available for main categories',
      );
    }

    const config = await this.categoryConfigRepository.findOne({
      where: { categoryId },
    });

    if (!config) {
      throw new NotFoundException('Configuration not found');
    }

    return {
      requiredVendorDocuments: config.requiredVendorDocuments || undefined,
      mandatoryProductFields: config.mandatoryProductFields || undefined,
      returnPolicy: config.returnPolicy,
      returnReplacePeriodDays: config.returnReplacePeriodDays || undefined,
      pricing: {
        min: Number(config.minPrice),
        max: Number(config.maxPrice),
        tierId: config.pricingTierId || undefined,
      },
      charges: {
        local: Number(config.localCharge),
        regional: Number(config.regionalCharge),
        national: Number(config.nationalCharge),
      },
    };
  }

  async getCategoryTree(
    parentId: string | null = null,
  ): Promise<CategoryResponseDto[]> {
    const query = this.categoryRepository.createQueryBuilder('cat');

    if (parentId === null) {
      query.where('cat.parentId IS NULL');
    } else {
      query.where('cat.parentId = :parentId', { parentId });
    }

    const categories = await query
      .andWhere('cat.isActive = :isActive', { isActive: true })
      .orderBy('cat.name', 'ASC')
      .getMany();

    const dtos: CategoryResponseDto[] = [];
    for (const cat of categories) {
      const children = await this.getCategoryTree(cat.id);
      dtos.push(this.mapToResponseDto(cat, children));
    }

    return dtos;
  }

  async getCategoryTreePaginated(searchDto: {
    search?: string;
    level?: string;
    parentId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: CategoryResponseDto[];
    meta: {
      currentPage: number;
      pageSize: number;
      totalPages: number;
      currentRows: number;
      totalRows: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  }> {
    const page = searchDto.page || 1;
    const pageSize = searchDto.pageSize || 20;
    const skip = (page - 1) * pageSize;

    // Build query for root categories
    const query = this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.isActive = :isActive', { isActive: true });

    // Apply filters
    if (searchDto.search) {
      query.andWhere('LOWER(cat.name) LIKE LOWER(:search)', {
        search: `%${searchDto.search}%`,
      });
    }

    if (searchDto.level !== undefined) {
      const numericLevel: number | undefined =
        CategoryLevelToNumber[searchDto.level];
      if (numericLevel !== undefined) {
        query.andWhere('cat.level = :level', { level: numericLevel });
      }
    }

    if (searchDto.parentId) {
      query.andWhere('cat.parentId = :parentId', {
        parentId: searchDto.parentId,
      });
    } else if (!searchDto.level && !searchDto.search) {
      // Default: show only root categories if no filters
      query.andWhere('cat.parentId IS NULL');
    }

    // Get total count
    const totalRows = await query.getCount();

    // Get paginated root categories
    const categories = await query
      .orderBy('cat.level', 'ASC')
      .addOrderBy('cat.name', 'ASC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    // Build tree for each category
    const data: CategoryResponseDto[] = [];
    for (const cat of categories) {
      const children = await this.getCategoryTree(cat.id);
      data.push(this.mapToResponseDto(cat, children));
    }

    const totalPages = Math.ceil(totalRows / pageSize);
    const currentRows = Math.min(pageSize, totalRows - skip);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        currentRows: Math.max(0, currentRows),
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async getCategoryById(id: string): Promise<CategoryResponseDto> {
    const category = await this.categoryRepository.findOne({
      where: { id, isActive: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.mapToResponseDto(category);
  }

  async searchCategories(searchDto: {
    search?: string;
    level?: string;
    parentId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    data: Array<{
      id: string;
      name: string;
      slug: string;
      level: number;
      parentId?: string;
      images?: string[];
      subcategoryCount: number;
      childCategoryCount: number;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }>;
    meta: {
      currentPage: number;
      pageSize: number;
      totalPages: number;
      currentRows: number;
      totalRows: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  }> {
    const page = searchDto.page || 1;
    const pageSize = searchDto.pageSize || 20;
    const skip = (page - 1) * pageSize;

    // Build optimized query with indexes
    const query = this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.isActive = :isActive', { isActive: true });

    // Search by name (uses LIKE with index)
    if (searchDto.search) {
      query.andWhere('LOWER(cat.name) LIKE LOWER(:search)', {
        search: `%${searchDto.search}%`,
      });
    }

    // Filter by level (indexed) - Convert string enum to number
    if (searchDto.level !== undefined) {
      const numericLevel: number | undefined =
        CategoryLevelToNumber[searchDto.level];
      if (numericLevel !== undefined) {
        query.andWhere('cat.level = :level', { level: numericLevel });
      }
    }

    // Filter by parent (indexed)
    if (searchDto.parentId) {
      query.andWhere('cat.parentId = :parentId', {
        parentId: searchDto.parentId,
      });
    } else if (searchDto.parentId === null) {
      query.andWhere('cat.parentId IS NULL');
    }

    // Get total count
    const totalRows = await query.getCount();

    // Get paginated results
    const categories = await query
      .orderBy('cat.level', 'ASC')
      .addOrderBy('cat.name', 'ASC')
      .skip(skip)
      .take(pageSize)
      .getMany();

    // Efficiently get counts using batch queries
    const categoryIds = categories.map((c) => c.id);
    const subcategoryCounts = categoryIds.length
      ? await this.categoryRepository
        .createQueryBuilder('cat')
        .select('cat.parentId', 'parentId')
        .addSelect('COUNT(*)', 'count')
        .where('cat.parentId IN (:...ids)', { ids: categoryIds })
        .andWhere('cat.isActive = :isActive', { isActive: true })
        .groupBy('cat.parentId')
        .getRawMany()
      : [];

    const subcategoryMap = new Map<string, number>(
      subcategoryCounts.map((sc: { parentId: string; count: string }) => [
        sc.parentId,
        parseInt(sc.count, 10),
      ]),
    );

    // Get child category counts (grandchildren)
    const data = await Promise.all(
      categories.map(async (cat) => {
        const subcategoryCount = subcategoryMap.get(cat.id) || 0;

        let childCategoryCount = 0;
        if (subcategoryCount > 0) {
          // Get subcategory IDs
          const subcategories = await this.categoryRepository.find({
            where: { parentId: cat.id, isActive: true },
            select: ['id'],
          });

          if (subcategories.length > 0) {
            childCategoryCount = await this.categoryRepository.count({
              where: subcategories.map((s) => ({
                parentId: s.id,
                isActive: true,
              })),
            });
          }
        }

        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          level: cat.level,
          parentId: cat.parentId || undefined,
          images: cat.images || undefined,
          subcategoryCount,
          childCategoryCount,
          isActive: cat.isActive,
          createdAt: cat.createdAt,
          updatedAt: cat.updatedAt,
        };
      }),
    );

    const totalPages = Math.ceil(totalRows / pageSize);
    const currentRows = Math.min(pageSize, totalRows - skip);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        currentRows: Math.max(0, currentRows),
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async getRootCategoriesWithCounts(
    page: number = 1,
    pageSize: number = 20,
  ): Promise<{
    data: Array<{
      id: string;
      name: string;
      slug: string;
      images?: string[];
      subcategoryCount: number;
      childCategoryCount: number;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }>;
    meta: {
      currentPage: number;
      pageSize: number;
      totalPages: number;
      currentRows: number;
      totalRows: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
  }> {
    const skip = (page - 1) * pageSize;

    const [rootCategories, totalRows] =
      await this.categoryRepository.findAndCount({
        where: { parentId: IsNull(), isActive: true },
        order: { name: 'ASC' },
        skip,
        take: pageSize,
      });

    const data = await Promise.all(
      rootCategories.map(async (root) => {
        const subcategories = await this.categoryRepository.find({
          where: { parentId: root.id, isActive: true },
        });

        let childCategoryCount = 0;
        for (const sub of subcategories) {
          const childCount = await this.categoryRepository.count({
            where: { parentId: sub.id, isActive: true },
          });
          childCategoryCount += childCount;
        }

        return {
          id: root.id,
          name: root.name,
          slug: root.slug,
          images: root.images || undefined,
          subcategoryCount: subcategories.length,
          childCategoryCount,
          isActive: root.isActive,
          createdAt: root.createdAt,
          updatedAt: root.updatedAt,
        };
      }),
    );

    const totalPages = Math.ceil(totalRows / pageSize);
    const currentRows = Math.min(pageSize, totalRows - skip);

    return {
      data,
      meta: {
        currentPage: page,
        pageSize,
        totalPages,
        currentRows: Math.max(0, currentRows),
        totalRows,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async getAllCategories(filters?: {
    skip?: number;
    take?: number;
  }): Promise<{ data: CategoryResponseDto[]; total: number }> {
    const skip = filters?.skip || 0;
    const take = filters?.take || 20;

    const [categories, total] = await this.categoryRepository.findAndCount({
      where: { isActive: true },
      order: { level: 'ASC', name: 'ASC' },
      skip,
      take,
    });

    return {
      data: categories.map((cat) => this.mapToResponseDto(cat)),
      total,
    };
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    this.logger.log(`Updating category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (dto.name) {
      category.name = dto.name;
      const newSlug = this.generateSlug(dto.name);
      if (newSlug !== category.slug) {
        await this.validateUniqueSlug(newSlug, category.parentId, id);
        category.slug = newSlug;

        const { fullPath, level } = await this.buildFullPath(
          category.parentId,
          newSlug,
        );
        category.fullPath = fullPath;
        category.level = level;

        await this.updateDescendantPaths(category);
      }
    }

    if (dto.isActive !== undefined) {
      category.isActive = dto.isActive;
    }

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`Category updated: ${id}`);
    return this.mapToResponseDto(saved);
  }

  private async updateDescendantPaths(category: Category): Promise<void> {
    const descendants = await this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.fullPath LIKE :path', {
        path: `${category.fullPath}/%`,
      })
      .getMany();

    for (const desc of descendants) {
      const relativePath = desc.fullPath.slice(category.fullPath.length + 1);
      desc.fullPath = `${category.fullPath}/${relativePath}`;
      desc.level = category.level + relativePath.split('/').length;
    }

    if (descendants.length > 0) {
      await this.categoryRepository.save(descendants);
    }
  }

  async softDeleteCategory(id: string): Promise<CategoryResponseDto> {
    this.logger.log(`Soft deleting category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    category.isActive = false;
    const saved = await this.categoryRepository.save(category);
    this.logger.log(`Category soft deleted: ${id}`);
    return this.mapToResponseDto(saved);
  }

  async deleteCategory(id: string): Promise<void> {
    this.logger.log(`Deleting category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const childrenCount = await this.categoryRepository.count({
      where: { parentId: id },
    });

    if (childrenCount > 0) {
      throw new BadRequestException(
        'Cannot delete category with subcategories',
      );
    }

    await this.categoryRepository.remove(category);
    this.logger.log(`Category deleted: ${id}`);
  }

  private mapToResponseDto(
    category: Category,
    children?: CategoryResponseDto[],
  ): CategoryResponseDto {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId || undefined,
      fullPath: category.fullPath,
      level: category.level,
      images: category.images || undefined,
      isActive: category.isActive,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      children,
    };
  }
}
