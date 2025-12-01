import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Category } from '../entities/category.entity';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { CategoryResponseDto } from '../dto/category-response.dto';

@Injectable()
export class CategoryService {
  private readonly logger = new Logger(CategoryService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  /**
   * Generate slug from name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  /**
   * Validate that new parent is not in the current category's subtree
   */
  private async validateNoCircularReference(
    categoryId: string,
    newParentId: string | null,
  ): Promise<void> {
    if (!newParentId) return;

    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const newParent = await this.categoryRepository.findOne({
      where: { id: newParentId },
    });

    if (!newParent) {
      throw new NotFoundException('Parent category not found');
    }

    // Check if newParent.fullPath starts with category.fullPath (circular reference)
    if (
      newParent.id === categoryId ||
      newParent.fullPath.startsWith(category.fullPath + '/')
    ) {
      throw new BadRequestException(
        'Cannot set a child category as parent (circular reference)',
      );
    }
  }

  /**
   * Build full path for a category
   */
  private async buildFullPath(
    parentId: string | null,
    slug: string,
  ): Promise<{ fullPath: string; level: number }> {
    if (!parentId) {
      return {
        fullPath: slug,
        level: 0,
      };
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

  /**
   * Check for duplicate slug under same parent
   */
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

  /**
   * Create a new category
   */
  async createCategory(
    createDto: CreateCategoryDto,
    adminId: string,
  ): Promise<CategoryResponseDto> {
    this.logger.log(`Creating category: ${createDto.name}`);

    const slug = createDto.slug || this.generateSlug(createDto.name);
    const parentId = createDto.parentId || null;

    await this.validateUniqueSlug(slug, parentId);

    const { fullPath, level } = await this.buildFullPath(parentId, slug);

    const category = this.categoryRepository.create({
      name: createDto.name,
      slug,
      description: createDto.description,
      image: createDto.image,
      parentId,
      fullPath,
      level,
      displayOrder: createDto.displayOrder || 0,
      createdByAdminId: adminId,
      isActive: true,
    });

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`Category created: ${saved.id}`);
    return this.mapToResponseDto(saved);
  }

  /**
   * Get all root categories (level 0)
   */
  async getRootCategories(): Promise<CategoryResponseDto[]> {
    this.logger.log('Fetching root categories');

    const categories = await this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.parentId IS NULL')
      .orderBy('cat.displayOrder', 'ASC')
      .addOrderBy('cat.name', 'ASC')
      .getMany();

    return categories.map((cat) => this.mapToResponseDto(cat));
  }

  /**
   * Get category tree (recursive)
   */
  async getCategoryTree(
    parentId: string | null = null,
  ): Promise<CategoryResponseDto[]> {
    this.logger.log(`Fetching category tree for parent: ${parentId}`);

    const query = this.categoryRepository.createQueryBuilder('cat');

    if (parentId === null) {
      query.where('cat.parentId IS NULL');
    } else {
      query.where('cat.parentId = :parentId', { parentId });
    }

    const categories = await query
      .orderBy('cat.displayOrder', 'ASC')
      .addOrderBy('cat.name', 'ASC')
      .getMany();

    const dtos: CategoryResponseDto[] = [];
    for (const cat of categories) {
      const dto = this.mapToResponseDto(cat);
      dto.children = await this.getCategoryTree(cat.id);
      dtos.push(dto);
    }

    return dtos;
  }

  /**
   * Get single category by ID
   */
  async getCategoryById(id: string): Promise<CategoryResponseDto> {
    this.logger.log(`Fetching category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.mapToResponseDto(category);
  }

  /**
   * Get all descendants of a category
   */
  async getCategorySubtree(categoryId: string): Promise<CategoryResponseDto[]> {
    this.logger.log(`Fetching subtree for category: ${categoryId}`);

    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const descendants = await this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.fullPath LIKE :path', {
        path: `${category.fullPath}%`,
      })
      .orWhere('cat.id = :id', { id: categoryId })
      .orderBy('cat.level', 'ASC')
      .addOrderBy('cat.displayOrder', 'ASC')
      .getMany();

    return descendants.map((cat) => this.mapToResponseDto(cat));
  }

  /**
   * Get children of a category
   */
  async getCategoryChildren(
    categoryId: string,
  ): Promise<CategoryResponseDto[]> {
    this.logger.log(`Fetching children for category: ${categoryId}`);

    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const children = await this.categoryRepository.find({
      where: { parentId: categoryId },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });

    return children.map((cat) => this.mapToResponseDto(cat));
  }

  /**
   * Search categories by name
   */
  async searchCategories(searchTerm: string): Promise<CategoryResponseDto[]> {
    this.logger.log(`Searching categories: ${searchTerm}`);

    const categories = await this.categoryRepository.find({
      where: { name: ILike(`%${searchTerm}%`) },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });

    return categories.map((cat) => this.mapToResponseDto(cat));
  }

  /**
   * Update category
   */
  async updateCategory(
    id: string,
    updateDto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    this.logger.log(`Updating category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (updateDto.slug && updateDto.slug !== category.slug) {
      await this.validateUniqueSlug(updateDto.slug, category.parentId, id);
      category.slug = updateDto.slug;

      // Rebuild full path and level
      const { fullPath, level } = await this.buildFullPath(
        category.parentId,
        updateDto.slug,
      );
      category.fullPath = fullPath;
      category.level = level;

      // Update all descendants
      await this.updateDescendantPaths(category);
    }

    if (updateDto.name) category.name = updateDto.name;
    if (updateDto.description !== undefined)
      category.description = updateDto.description;
    if (updateDto.image !== undefined) category.image = updateDto.image;
    if (updateDto.displayOrder !== undefined)
      category.displayOrder = updateDto.displayOrder;
    if (updateDto.isActive !== undefined)
      category.isActive = updateDto.isActive;

    const saved = await this.categoryRepository.save(category);
    this.logger.log(`Category updated: ${id}`);
    return this.mapToResponseDto(saved);
  }

  /**
   * Update all descendants when parent path changes
   */
  private async updateDescendantPaths(category: Category): Promise<void> {
    this.logger.log(`Updating descendant paths for: ${category.id}`);

    const descendants = await this.categoryRepository
      .createQueryBuilder('cat')
      .where('cat.fullPath LIKE :path', {
        path: `${category.fullPath}/%`,
      })
      .getMany();

    for (const desc of descendants) {
      const relativePath = desc.fullPath.slice(category.fullPath.length + 1); // +1 for '/'
      desc.fullPath = `${category.fullPath}/${relativePath}`;
      desc.level = category.level + relativePath.split('/').length;
    }

    if (descendants.length > 0) {
      await this.categoryRepository.save(descendants);
      this.logger.log(`Updated ${descendants.length} descendant paths`);
    }
  }

  /**
   * Delete category (only if no children)
   */
  async deleteCategory(id: string): Promise<void> {
    this.logger.log(`Deleting category: ${id}`);

    const category = await this.categoryRepository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check for children
    const childrenCount = await this.categoryRepository.count({
      where: { parentId: id },
    });

    if (childrenCount > 0) {
      throw new BadRequestException(
        'Cannot delete category with subcategories. Delete children first.',
      );
    }

    await this.categoryRepository.remove(category);
    this.logger.log(`Category deleted: ${id}`);
  }

  /**
   * Soft delete category (mark as inactive)
   */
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

  /**
   * Get all active categories
   */
  async getAllActiveCategories(): Promise<CategoryResponseDto[]> {
    this.logger.log('Fetching all active categories');

    const categories = await this.categoryRepository.find({
      where: { isActive: true },
      order: { level: 'ASC', displayOrder: 'ASC', name: 'ASC' },
    });

    return categories.map((cat) => this.mapToResponseDto(cat));
  }

  /**
   * Map entity to response DTO
   */
  private mapToResponseDto(category: Category): CategoryResponseDto {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      parentId: category.parentId || undefined,
      fullPath: category.fullPath,
      level: category.level,
      isActive: category.isActive,
      displayOrder: category.displayOrder,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
