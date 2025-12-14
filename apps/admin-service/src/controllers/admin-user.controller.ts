import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { AdminUserService } from '../services/admin-user.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../../../../common/src/guards/super-admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { CreateSubAdminDto } from '../dto/create-sub-admin.dto';
import { PaginationQueryDto } from '../dto/pagination-query.dto';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { PaginatedDataDto } from '../../../../common/src/dto/api-response.dto';
import { SubAdminListItemDto } from '../dto/sub-admin-response.dto';

@ApiTags('Sub-Admins')
@ApiBearerAuth('bearerAuth')
@Controller('admin/sub-admins')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class AdminUserController {
  constructor(private readonly adminUserService: AdminUserService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new sub-admin (Super Admin only)' })
  async create(@Body() dto: CreateSubAdminDto) {
    return this.adminUserService.createSubAdmin(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List all sub-admins with pagination (Super Admin only)',
  })
  @ApiOkResponse({
    description: 'Paginated list of sub-admins',
    type: PaginatedDataDto<SubAdminListItemDto>,
  })
  async findAll(@Query() paginationQuery: PaginationQueryDto) {
    const { data, meta } = await this.adminUserService.findAll(
      paginationQuery.page,
      paginationQuery.pageSize,
    );
    return ResponseUtil.paginated(data, meta);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get sub-admin details (Super Admin only)' })
  async findOne(@Param('id') id: string) {
    return this.adminUserService.findOne(id);
  }
}
