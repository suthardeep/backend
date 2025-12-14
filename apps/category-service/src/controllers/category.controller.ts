import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CategoryService } from '../services/category.service';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { CategoryResponseDto } from '../dto/category-response.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { AdminGuard } from '../../../../common/src/guards/admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ApiResponseDto } from '../../../../common/src/dto/api-response.dto';

@ApiTags('Admin Categories')
@Controller('admin/categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  /**
   * POST /api/v1/admin/categories
   * Create a new category
   */
  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Create a new category',
    description: 'Creates a new product category with optional parent category',
  })
  @ApiResponse({
    status: 201,
    description: 'Category created successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation errors or circular reference',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing token',
  })
  async createCategory(
    @Body() createDto: CreateCategoryDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<CategoryResponseDto> {
    return this.categoryService.createCategory(createDto, req.user.sub);
  }

  /**
   * GET /api/v1/admin/categories/tree
   * Get full category tree (hierarchical)
   */
  @Get('tree')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get complete category tree',
    description: 'Fetches all categories in hierarchical tree structure',
  })
  @ApiResponse({
    status: 200,
    description: 'Category tree fetched successfully',
    type: ApiResponseDto,
  })
  async getCategoryTree(): Promise<CategoryResponseDto[]> {
    return this.categoryService.getCategoryTree();
  }

  /**
   * GET /api/v1/admin/categories/root
   * Get root categories only
   */
  @Get('root')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get root categories',
    description: 'Fetches only top-level categories (no parent)',
  })
  @ApiResponse({
    status: 200,
    description: 'Root categories fetched successfully',
    type: ApiResponseDto,
  })
  async getRootCategories(): Promise<CategoryResponseDto[]> {
    return this.categoryService.getRootCategories();
  }

  /**
   * GET /api/v1/admin/categories/search
   * Search categories by name
   */
  @Get('search')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Search categories',
    description: 'Search categories by name',
  })
  @ApiQuery({
    name: 'q',
    description: 'Search term',
    example: 'fashion',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results',
    type: ApiResponseDto,
  })
  async searchCategories(
    @Query('q') searchTerm: string,
  ): Promise<CategoryResponseDto[]> {
    return this.categoryService.searchCategories(searchTerm);
  }

  /**
   * GET /api/v1/admin/categories/:id
   * Get single category by ID
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get category by ID',
    description: 'Retrieves a single category by its unique identifier',
  })
  @ApiParam({
    name: 'id',
    description: 'Category UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Category fetched successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Category not found',
  })
  async getCategoryById(@Param('id') id: string): Promise<CategoryResponseDto> {
    return this.categoryService.getCategoryById(id);
  }

  /**
   * GET /api/v1/admin/categories/:id/children
   * Get direct children of a category
   */
  @Get(':id/children')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get category children',
    description: 'Retrieves direct child categories only (not descendants)',
  })
  @ApiParam({
    name: 'id',
    description: 'Parent category UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Category children fetched successfully',
    type: ApiResponseDto,
  })
  async getCategoryChildren(
    @Param('id') id: string,
  ): Promise<CategoryResponseDto[]> {
    return this.categoryService.getCategoryChildren(id);
  }

  /**
   * GET /api/v1/admin/categories/:id/subtree
   * Get all descendants of a category
   */
  @Get(':id/subtree')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Get category subtree',
    description: 'Retrieves all descendant categories (hierarchical)',
  })
  @ApiParam({
    name: 'id',
    description: 'Category UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Category subtree fetched successfully',
    type: ApiResponseDto,
  })
  async getCategorySubtree(
    @Param('id') id: string,
  ): Promise<CategoryResponseDto[]> {
    return this.categoryService.getCategorySubtree(id);
  }

  /**
   * PATCH /api/v1/admin/categories/:id
   * Update category
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Update category',
    description:
      'Updates category information (name, description, image, etc.)',
  })
  @ApiParam({
    name: 'id',
    description: 'Category UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Category updated successfully',
    type: ApiResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Category not found',
  })
  async updateCategory(
    @Param('id') id: string,
    @Body() updateDto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoryService.updateCategory(id, updateDto);
  }

  /**
   * DELETE /api/v1/admin/categories/:id
   * Delete category (hard delete)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Delete category',
    description:
      'Permanently deletes a category (only if it has no subcategories)',
  })
  @ApiParam({
    name: 'id',
    description: 'Category UUID',
  })
  @ApiResponse({
    status: 204,
    description: 'Category deleted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot delete - category has subcategories',
  })
  @ApiResponse({
    status: 404,
    description: 'Category not found',
  })
  async deleteCategory(@Param('id') id: string): Promise<void> {
    await this.categoryService.deleteCategory(id);
  }

  /**
   * PATCH /api/v1/admin/categories/:id/deactivate
   * Soft delete category (mark as inactive)
   */
  @Patch(':id/deactivate')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @UseInterceptors(TransformInterceptor)
  @ApiOperation({
    summary: 'Deactivate category',
    description: 'Marks category as inactive (soft delete)',
  })
  @ApiParam({
    name: 'id',
    description: 'Category UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Category deactivated successfully',
    type: ApiResponseDto,
  })
  async softDeleteCategory(
    @Param('id') id: string,
  ): Promise<CategoryResponseDto> {
    return this.categoryService.softDeleteCategory(id);
  }
}
