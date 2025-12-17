import {
  Controller,
  Get,
  Post,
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
import { CreateCategoryTreeDto } from '../dto/create-category-tree.dto';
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
  constructor(private readonly categoryService: CategoryService) { }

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
