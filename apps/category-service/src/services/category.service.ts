import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Category } from '../entities/category.entity';
import { CategoryConfig } from '../entities/category-config.entity';
import { PricingTier } from '../entities/pricing-tier.entity';
import { CreateCategoryTreeDto } from '../dto/create-category-tree.dto';
import {
  CategoryConfigDto,
  VendorDocumentGroupDto,
  ProductFieldGroupDto,
  PricingTierDto,
} from '../dto/category-config.dto';
import {
  UpdateCategoryTreeDto,
  CategoryUpdateNodeDto,
} from '../dto/update-category.dto';
import {
  CategoryResponseDto,
  CategoryTreeResponseDto,
} from '../dto/category-response.dto';
import { CategoryLevelToNumber } from '../dto/category-search.dto';

@Injectable()
export class CategoryService {
  private readonly logger = new Logger(CategoryService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(CategoryConfig)
    private readonly categoryConfigRepository: Repository<CategoryConfig>,
    @InjectRepository(PricingTier)
    private readonly pricingTierRepository: Repository<PricingTier>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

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
        images: dto.category.image ? [dto.category.image] : [],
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
          images: sub.image ? [sub.image] : [],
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
              images: child.image ? [child.image] : [],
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

      // We need to return the full tree structure that was created
      // Since mapToResponseDto can accept children, we *could* construct it from the saved entities
      // But for now, ensuring config is returned is the priority.
      // Re-fetching the tree or constructing it manually?
      // Let's attach the config at least.
      return this.mapToResponseDto(savedMain, undefined, dto.config);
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

    // Fetch tier details if tierId exists
    let tierDetails: PricingTierDto | undefined;
    if (config.pricingTierId) {
      const tier = await this.pricingTierRepository.findOne({
        where: { id: config.pricingTierId },
      });
      if (tier) {
        tierDetails = {
          id: tier.id,
          name: tier.name,
          platformCharges: Number(tier.platformCharges),
          platformChargesType: tier.platformChargesType,
          closingFee: Number(tier.closingFee),
          closingFeeType: tier.closingFeeType,
          referralFee: Number(tier.referralFee),
          referralFeeType: tier.referralFeeType,
          aavakCoins: tier.aavakCoins,
        };
      }
    }

    return {
      requiredVendorDocuments: config.requiredVendorDocuments || undefined,
      mandatoryProductFields: config.mandatoryProductFields || undefined,
      returnPolicy: config.returnPolicy,
      returnReplacePeriodDays: config.returnReplacePeriodDays || undefined,
      pricing: {
        min: Number(config.minPrice),
        max: Number(config.maxPrice),
        tierId: tierDetails?.id,
        tier: tierDetails,
      },
      charges: {
        local: Number(config.localCharge),
        regional: Number(config.regionalCharge),
        national: Number(config.nationalCharge),
      },
    };
  }

  async getCategoryRequirements(
    categoryIds: string[],
  ): Promise<CategoryConfigDto> {
    if (!categoryIds || categoryIds.length === 0) {
      throw new BadRequestException('Category IDs are required');
    }

    // Get categories to find parents if needed
    const categories = await this.categoryRepository.find({
      where: categoryIds.map((id) => ({ id })),
      relations: [],
    });

    if (categories.length === 0) {
      throw new NotFoundException('No categories found with provided IDs');
    }

    const rootCategoryIds = new Set<string>();

    // For each category, find its root (level 0) category
    for (const cat of categories) {
      if (cat.level === 0) {
        rootCategoryIds.add(cat.id);
      } else {
        // Traverse up to find root category
        const rootId = await this.findRootCategoryId(cat);
        if (rootId) {
          rootCategoryIds.add(rootId);
        }
      }
    }

    if (rootCategoryIds.size === 0) {
      throw new NotFoundException(
        'No root category found for provided categories',
      );
    }

    const configs = await this.categoryConfigRepository
      .createQueryBuilder('config')
      .where('config.categoryId IN (:...ids)', {
        ids: Array.from(rootCategoryIds),
      })
      .getMany();

    if (configs.length === 0) {
      throw new NotFoundException('No configuration found for the categories');
    }

    const vendorDocsMap = new Map<string, Set<string>>();
    const productFieldsMap = new Map<string, Set<string>>();
    let mergedConfig: CategoryConfig | null = null;

    for (const config of configs) {
      // Use the first config as base for full config (or merge if needed)
      if (!mergedConfig) {
        mergedConfig = config;
      }

      if (config.requiredVendorDocuments) {
        for (const group of config.requiredVendorDocuments) {
          if (!vendorDocsMap.has(group.groupName)) {
            vendorDocsMap.set(group.groupName, new Set());
          }
          const docSet = vendorDocsMap.get(group.groupName);
          if (docSet && group.documents) {
            group.documents.forEach((doc) => docSet.add(doc));
          }
        }
      }

      if (config.mandatoryProductFields) {
        for (const group of config.mandatoryProductFields) {
          if (!productFieldsMap.has(group.groupName)) {
            productFieldsMap.set(group.groupName, new Set());
          }
          const fieldSet = productFieldsMap.get(group.groupName);
          if (fieldSet && group.fieldNames) {
            group.fieldNames.forEach((field) => fieldSet.add(field));
          }
        }
      }
    }

    const requiredVendorDocuments: VendorDocumentGroupDto[] = [];
    vendorDocsMap.forEach((docs, groupName) => {
      requiredVendorDocuments.push({
        groupName,
        documents: Array.from(docs),
      });
    });

    const mandatoryProductFields: ProductFieldGroupDto[] = [];
    productFieldsMap.forEach((fields, groupName) => {
      mandatoryProductFields.push({
        groupName,
        fieldNames: Array.from(fields),
      });
    });

    // Fetch tier details if tierId exists
    let tierDetails: PricingTierDto | undefined;
    if (mergedConfig!.pricingTierId) {
      const tier = await this.pricingTierRepository.findOne({
        where: { id: mergedConfig!.pricingTierId },
      });
      if (tier) {
        tierDetails = {
          id: tier.id,
          name: tier.name,
          platformCharges: Number(tier.platformCharges),
          platformChargesType: tier.platformChargesType,
          closingFee: Number(tier.closingFee),
          closingFeeType: tier.closingFeeType,
          referralFee: Number(tier.referralFee),
          referralFeeType: tier.referralFeeType,
          aavakCoins: tier.aavakCoins,
        };
      }
    }

    // Return flat config structure
    return {
      requiredVendorDocuments:
        requiredVendorDocuments.length > 0
          ? requiredVendorDocuments
          : undefined,
      mandatoryProductFields:
        mandatoryProductFields.length > 0 ? mandatoryProductFields : undefined,
      returnPolicy: mergedConfig!.returnPolicy,
      returnReplacePeriodDays:
        mergedConfig!.returnReplacePeriodDays || undefined,
      pricing: {
        min: Number(mergedConfig!.minPrice),
        max: Number(mergedConfig!.maxPrice),
        tier: tierDetails,
      },
      charges: {
        local: Number(mergedConfig!.localCharge),
        regional: Number(mergedConfig!.regionalCharge),
        national: Number(mergedConfig!.nationalCharge),
      },
    };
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
      const numericLevel = CategoryLevelToNumber[searchDto.level] as
        | number
        | undefined;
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

  async getCategoryById(id: string): Promise<CategoryTreeResponseDto> {
    const category = await this.categoryRepository.findOne({
      where: { id, isActive: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    let config: CategoryConfigDto | undefined;

    // Always get config - propagate from parent if this is a subcategory
    if (category.level === 0) {
      try {
        config = await this.getCategoryConfig(id);
      } catch {
        // Config not found, continue without it
      }
    } else {
      // For subcategories (level > 0), find root category and get its config
      const rootId = await this.findRootCategoryId(category);
      if (rootId) {
        try {
          config = await this.getCategoryConfig(rootId);
        } catch {
          // Config not found, continue without it
        }
      }
    }

    // Fetch children (SubCategories/ChildCategories)
    // We can reuse getCategoryTree but pass this ID as parent.
    // getCategoryTree(id) returns the *children* of the ID passed.
    const children = await this.getCategoryTree(id);

    // Map to Symmetric Structure
    return {
      category: this.mapToResponseDto(category),
      subCategories: children || [],
      config,
    };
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
      const numericLevel = CategoryLevelToNumber[searchDto.level] as
        | number
        | undefined;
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

  async updateCategory(
    id: string,
    treeDto: UpdateCategoryTreeDto,
  ): Promise<CategoryTreeResponseDto> {
    this.logger.log(`Updating category: ${id}`);

    // TODO: After updating category, sync changes across related entities:
    // - Update products that reference this category
    // - Propagate config changes to child categories if needed
    // - Update vendor requirements if category config changed
    // - Consider event-driven approach (publish CategoryUpdated event)

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const categoryUpdate = treeDto.category;

    if (categoryUpdate) {
      if (categoryUpdate.name) {
        category.name = categoryUpdate.name;
        const newSlug = this.generateSlug(categoryUpdate.name);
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

      if (categoryUpdate.isActive !== undefined) {
        category.isActive = categoryUpdate.isActive;
      }

      // Update Images
      if (categoryUpdate.image) {
        category.images = [categoryUpdate.image];
      }
    }

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`Category updated: ${id}`);

    const configUpdate = treeDto.config;
    let config: CategoryConfigDto | undefined;

    if (saved.level === 0) {
      if (configUpdate) {
        // Update or Create Config
        let configEntity = await this.categoryConfigRepository.findOne({
          where: { categoryId: saved.id },
        });

        if (!configEntity) {
          configEntity = this.categoryConfigRepository.create({
            categoryId: saved.id,
          });
        }

        // Apply updates
        if (configUpdate.requiredVendorDocuments !== undefined)
          configEntity.requiredVendorDocuments =
            configUpdate.requiredVendorDocuments;
        if (configUpdate.mandatoryProductFields !== undefined)
          configEntity.mandatoryProductFields =
            configUpdate.mandatoryProductFields;
        if (configUpdate.returnPolicy !== undefined)
          configEntity.returnPolicy = configUpdate.returnPolicy;
        if (configUpdate.returnReplacePeriodDays !== undefined)
          configEntity.returnReplacePeriodDays =
            configUpdate.returnReplacePeriodDays;

        if (configUpdate.pricing) {
          if (configUpdate.pricing.min !== undefined)
            configEntity.minPrice = configUpdate.pricing.min;
          if (configUpdate.pricing.max !== undefined)
            configEntity.maxPrice = configUpdate.pricing.max;
          if (configUpdate.pricing.tierId !== undefined)
            configEntity.pricingTierId = configUpdate.pricing.tierId;
        }

        if (configUpdate.charges) {
          if (configUpdate.charges.local !== undefined)
            configEntity.localCharge = configUpdate.charges.local;
          if (configUpdate.charges.regional !== undefined)
            configEntity.regionalCharge = configUpdate.charges.regional;
          if (configUpdate.charges.national !== undefined)
            configEntity.nationalCharge = configUpdate.charges.national;
        }

        await this.categoryConfigRepository.save(configEntity);
      }

      try {
        config = await this.getCategoryConfig(saved.id);
      } catch {
        // Config not found, continue without it
      }
    }

    // 3. Process Batch Updates (Auto-detect deletions)
    if (treeDto.subCategories && treeDto.subCategories.length > 0) {
      // Get IDs from incoming request
      const incomingIds = treeDto.subCategories
        .filter((sub) => sub.id)
        .map((sub) => sub.id!);

      // Find existing subcategories
      const existingSubcategories = await this.categoryRepository.find({
        where: { parentId: saved.id },
        select: ['id'],
      });

      // Auto-detect deletions (existing but not in incoming)
      const toDelete = existingSubcategories
        .filter((existing) => !incomingIds.includes(existing.id))
        .map((cat) => cat.id);

      if (toDelete.length > 0) {
        await this.processBatchDeletions(toDelete);
      }

      // Process upserts
      await this.processBatchUpserts(treeDto.subCategories, saved);
    }

    // Fetch children for symmetric response
    const children = await this.getCategoryTree(id);

    return {
      category: this.mapToResponseDto(saved),
      subCategories: children || [],
      config,
    };
  }

  private async processBatchDeletions(ids: string[]): Promise<void> {
    for (const id of ids) {
      try {
        await this.deleteCategory(id);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `Failed to batch delete category ${id}: ${errorMessage}`,
        );
        // Continue deleting others even if one fails? Or fail all?
        // User workflow implies "Try to delete these". We'll log warn and continue for robustness.
      }
    }
  }

  private async processBatchUpserts(
    nodes: CategoryUpdateNodeDto[],
    parent: Category,
  ): Promise<void> {
    for (const node of nodes) {
      if (!node.id) {
        // [CREATE] No ID -> Create New Child
        await this.createChildCategory(node, parent);
      } else {
        // [UPDATE] Has ID -> Update Existing
        await this.updateChildCategory(node, parent);
      }
    }
  }

  private async createChildCategory(
    node: CategoryUpdateNodeDto,
    parent: Category,
  ): Promise<void> {
    if (!node.name) {
      throw new BadRequestException('Category name is required');
    }

    // 1. Create the category
    const category = this.categoryRepository.create({
      name: node.name,
      isActive: true,
      images: node.image ? [node.image] : [],
      parentId: parent.id,
      // Calculate path/slug
    });

    category.slug = this.generateSlug(category.name);
    // Ensure unique slug (simple check)
    // In heavy concurrency this might need a loop or clearer error
    await this.validateUniqueSlug(category.slug, parent.id);

    const { fullPath, level } = await this.buildFullPath(
      parent.id,
      category.slug,
    );
    category.fullPath = fullPath;
    category.level = level;

    const saved = await this.categoryRepository.save(category);

    // 2. Recurse for its children
    if (node.children && node.children.length > 0) {
      await this.processBatchUpserts(node.children, saved);
    }
  }

  private async updateChildCategory(
    node: CategoryUpdateNodeDto,
    parent: Category,
  ): Promise<void> {
    if (!node.id) {
      throw new BadRequestException('Category ID is required for update');
    }

    const category = await this.categoryRepository.findOne({
      where: { id: node.id },
    });
    if (!category) return; // Skip if not found

    let pathChanged = false;

    if (node.name && node.name !== category.name) {
      category.name = node.name;
      const newSlug = this.generateSlug(node.name);
      if (newSlug !== category.slug) {
        await this.validateUniqueSlug(newSlug, parent.id, category.id);
        category.slug = newSlug;
        const { fullPath, level } = await this.buildFullPath(
          category.parentId, // Should we allow re-parenting? The logic assumes node is under 'parent'.
          // If the UI sends the tree structure, 'parent' IS the parent in the structure.
          // If the node was moved in UI, 'parent' here is the NEW parent.
          // So we should update parentId to 'parent.id'.
          newSlug,
        );
        category.parentId = parent.id; // Enforce structure parent
        category.fullPath = fullPath;
        category.level = level;
        pathChanged = true;
      }
    }

    // Capture parent change even if name didn't change (Move)
    if (category.parentId !== parent.id) {
      category.parentId = parent.id;
      const { fullPath, level } = await this.buildFullPath(
        parent.id,
        category.slug,
      );
      category.fullPath = fullPath;
      category.level = level;
      pathChanged = true;
    }

    if (node.image) category.images = [node.image];

    const saved = await this.categoryRepository.save(category);

    if (pathChanged) {
      await this.updateDescendantPaths(saved);
    }

    // Recurse
    if (node.children && node.children.length > 0) {
      await this.processBatchUpserts(node.children, saved);
    }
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
    config?: CategoryConfigDto,
  ): CategoryResponseDto {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId || undefined,
      fullPath: category.fullPath,
      level: category.level,
      image: category.images?.[0],
      isActive: category.isActive,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      children,
      config,
    };
  }

  /**
   * Find categories by IDs (for RPC calls)
   */
  async findByIds(
    ids: string[],
  ): Promise<Array<{ id: string; name: string; image?: string }>> {
    if (!ids || ids.length === 0) {
      return [];
    }

    const categories = await this.categoryRepository.find({
      where: { id: In(ids) },
      select: ['id', 'name', 'images'],
    });

    console.log(
      `🔍 [CategoryService] findByIds queried ${ids.length} IDs, found ${categories.length} categories`,
    );

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      image: cat.images?.[0] || undefined,
    }));
  }
}
