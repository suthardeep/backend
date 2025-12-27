import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CategoryService } from '../services/category.service';
import { CreateCategoryTreeDto } from '../dto/create-category-tree.dto';
import { UpdateCategoryTreeDto } from '../dto/update-category.dto';
import { CategorySearchDto } from '../dto/category-search.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../../../common/src';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { AuthenticatedRequest } from '../../../../common/src/types/auth.types';
import { ResponseUtil } from '../../../../common/src/utils/response.util';

@ApiTags('Categories')
@ApiBearerAuth('bearerAuth')
@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TransformInterceptor)
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Create category tree' })
  async create(
    @Body() dto: CreateCategoryTreeDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.categoryService.createCategoryTree(dto, req.user.sub);
  }

  @Get()
  @Roles('admin', 'vendor')
  @ApiOperation({ summary: 'Search and filter categories' })
  async searchCategories(@Query() searchDto: CategorySearchDto) {
    const { data, meta } =
      await this.categoryService.searchCategories(searchDto);
    return { data, meta };
  }

  @Get('tree')
  @Roles('admin', 'vendor')
  @ApiOperation({ summary: 'Get category tree with pagination' })
  async getCategoryTree(@Query() searchDto: CategorySearchDto) {
    const { data, meta } =
      await this.categoryService.getCategoryTreePaginated(searchDto);
    return { data, meta };
  }

  @Get('public/tree')
  @ApiOperation({ summary: 'Get public category tree (no auth required)' })
  async getPublicCategoryTree(@Query() searchDto: CategorySearchDto) {
    const { data, meta } =
      await this.categoryService.getCategoryTreePaginated(searchDto);
    return { data, meta };
  }

  @Get('requirements')
  @Roles('admin', 'vendor')
  @ApiOperation({ summary: 'Get category configuration and requirements' })
  async getRequirements(@Query('ids') ids: string) {
    const categoryIds = ids.split(',').map((id) => id.trim());
    return this.categoryService.getCategoryRequirements(
      categoryIds.filter(Boolean),
    );
  }

  @Get(':id')
  @Roles('admin', 'vendor')
  @ApiOperation({ summary: 'Get category by ID' })
  async getCategoryById(@Param('id') id: string) {
    return this.categoryService.getCategoryById(id);
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update category tree' })
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryTreeDto,
  ) {
    return this.categoryService.updateCategory(id, dto);
  }
}

// ===== RabbitMQ RPC Controller (No Auth Guards) =====
@Controller()
export class CategoryRpcController {
  constructor(private readonly categoryService: CategoryService) {}

  @MessagePattern('get-categories-by-ids')
  async getCategoriesByIds(
    @Payload() payload: { ids: string[] },
  ): Promise<Array<{ id: string; name: string; image?: string }>> {
    console.log(
      `📥 [CategoryRpcController] Received RPC: get-categories-by-ids with ${payload.ids.length} IDs`,
    );
    const result = await this.categoryService.findByIds(payload.ids);
    console.log(
      `📤 [CategoryRpcController] Returning ${result.length} categories`,
    );
    return result;
  }
}
