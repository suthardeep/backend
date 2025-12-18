import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
  UseInterceptors,
  UseFilters,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { CategoryService } from '../services/category.service';
import { PricingTierService } from '../services/pricing-tier.service';
import { CreateCategoryTreeDto } from '../dto/create-category-tree.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';
import { CreatePricingTierDto } from '../dto/create-pricing-tier.dto';
import { UpdatePricingTierDto } from '../dto/update-pricing-tier.dto';
import { PricingTierResponseDto } from '../dto/pricing-tier-response.dto';
import { CategoryResponseDto } from '../dto/category-response.dto';
import { CategoryListItemDto } from '../dto/category-list-response.dto';
import { CategorySearchDto } from '../dto/category-search.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../../../common/src';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { PaginatedDataDto } from '../../../../common/src';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

@ApiTags('Categories')
@ApiBearerAuth('bearerAuth')
@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class CategoryController {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly pricingTierService: PricingTierService,
  ) { }

  @Post()
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create category tree (Admin only)',
    description:
      'Creates complete category hierarchy (Category → Sub-category → Child-category) with all metadata in one transactional request',
  })
  @ApiCreatedResponse({
    description: 'Category tree created successfully',
    type: CategoryResponseDto,
  })
  async create(
    @Body() dto: CreateCategoryTreeDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<CategoryResponseDto> {
    return this.categoryService.createCategoryTree(dto, req.user.sub);
  }

  @Get()
  @Roles('admin', 'vendor')
  @ApiOperation({
    summary: 'Search and filter categories',
    description:
      'Search categories by name, filter by level (main/sub/child), parent ID, with pagination',
  })
  @ApiOkResponse({
    description: 'Paginated list of categories',
    type: PaginatedDataDto<CategoryListItemDto>,
  })
  async searchCategories(@Query() searchDto: CategorySearchDto) {
    const { data, meta } =
      await this.categoryService.searchCategories(searchDto);
    return ResponseUtil.paginated(data, meta);
  }

  @Get('tree')
  @Roles('admin', 'vendor')
  @ApiOperation({
    summary: 'Get category tree with search and pagination',
    description:
      'Returns hierarchical category tree structure with optional search and pagination',
  })
  @ApiOkResponse({
    description: 'Paginated category tree',
    type: PaginatedDataDto<CategoryResponseDto>,
  })
  async getCategoryTree(@Query() searchDto: CategorySearchDto) {
    const { data, meta } =
      await this.categoryService.getCategoryTreePaginated(searchDto);
    return ResponseUtil.paginated(data, meta);
  }

  // ===== PRICING TIER ENDPOINTS =====
  // IMPORTANT: These must come BEFORE :id route to avoid route conflicts

  @Post('pricing-tiers')
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create pricing tier (Admin only)',
    description: 'Create a new pricing tier configuration for categories',
  })
  @ApiCreatedResponse({
    description: 'Pricing tier created successfully',
    type: PricingTierResponseDto,
  })
  async createPricingTier(
    @Body() dto: CreatePricingTierDto,
  ): Promise<PricingTierResponseDto> {
    return this.pricingTierService.create(dto);
  }

  @Get('pricing-tiers')
  @Roles('admin')
  @ApiOperation({
    summary: 'Get all pricing tiers (Admin only)',
    description: 'Returns paginated list of pricing tier configurations with optional search',
  })
  @ApiOkResponse({
    description: 'Paginated list of pricing tiers',
    type: PaginatedDataDto<PricingTierResponseDto>,
  })
  async getAllPricingTiers(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
    @Query('search') search?: string,
  ) {
    const { data, meta } = await this.pricingTierService.findAll(
      Number(page),
      Number(pageSize),
      search,
    );
    return ResponseUtil.paginated(data, meta);
  }

  @Get('pricing-tiers/:id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Get pricing tier by ID (Admin only)',
    description: 'Returns single pricing tier configuration',
  })
  @ApiOkResponse({
    description: 'Pricing tier details',
    type: PricingTierResponseDto,
  })
  async getPricingTierById(
    @Param('id') id: string,
  ): Promise<PricingTierResponseDto> {
    return this.pricingTierService.findOne(id);
  }

  @Put('pricing-tiers/:id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Update pricing tier (Admin only)',
    description: 'Update an existing pricing tier configuration',
  })
  @ApiOkResponse({
    description: 'Pricing tier updated successfully',
    type: PricingTierResponseDto,
  })
  async updatePricingTier(
    @Param('id') id: string,
    @Body() dto: UpdatePricingTierDto,
  ): Promise<PricingTierResponseDto> {
    return this.pricingTierService.update(id, dto);
  }

  @Delete('pricing-tiers/:id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete pricing tier (Admin only)',
    description:
      'Delete a pricing tier if it is not being used in any category configuration',
  })
  async deletePricingTier(@Param('id') id: string): Promise<void> {
    return this.pricingTierService.delete(id);
  }

  @Get(':id')
  @Roles('admin', 'vendor')
  @ApiOperation({
    summary: 'Get category by ID',
    description: 'Returns single category with its children',
  })
  @ApiOkResponse({
    description: 'Category details',
    type: CategoryResponseDto,
  })
  async getCategoryById(@Param('id') id: string) {
    return this.categoryService.getCategoryById(id);
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Update category (Admin only)',
    description: 'Update category name or active status',
  })
  @ApiOkResponse({
    description: 'Category updated successfully',
    type: CategoryResponseDto,
  })
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoryService.updateCategory(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete category (Admin only)',
    description:
      'Permanently delete a category. Cannot delete if it has subcategories.',
  })
  async deleteCategory(@Param('id') id: string): Promise<void> {
    return this.categoryService.deleteCategory(id);
  }

  // @Get(':id/config')
  // @ApiOperation({
  //   summary: 'Get category configuration (Admin only)',
  //   description: 'Returns configuration for a main category',
  // })
  // @ApiOkResponse({
  //   description: 'Category configuration',
  //   type: CategoryConfigDto,
  // })
  // async getConfig(@Param('id') id: string): Promise<CategoryConfigDto> {
  //   return this.categoryService.getCategoryConfig(id);
  // }
}
