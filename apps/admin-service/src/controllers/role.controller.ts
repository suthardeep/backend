import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UseFilters,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { RoleService } from '../services/role.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { SuperAdminGuard } from '../../../../common/src/guards/super-admin.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { PaginationQueryDto, PaginatedDataDto } from '../../../../common/src';
import { ResponseUtil } from '../../../../common/src/utils/response.util';
import { RoleListItemDto } from '../dto/role-response.dto';
import { AuthenticatedRequest } from '../../../../common/src/interfaces/auth-request.interface';

@ApiTags('Roles')
@ApiBearerAuth('bearerAuth')
@Controller('roles')
@UseGuards(JwtAuthGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post()
  @UseGuards(SuperAdminGuard)
  @ApiOperation({ summary: 'Create a new role (Super Admin only)' })
  async create(@Body() dto: CreateRoleDto, @Req() req: AuthenticatedRequest) {
    return this.roleService.createRole(
      dto.name,
      dto.permissions,
      req.user!.sub!,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all roles with pagination and search' })
  @ApiOkResponse({
    description: 'Paginated list of roles',
    type: PaginatedDataDto<RoleListItemDto>,
  })
  async findAll(
    @Query() paginationQuery: PaginationQueryDto,
    @Query('search') search?: string,
  ) {
    const { data, meta } = await this.roleService.findAll(
      paginationQuery.page,
      paginationQuery.pageSize,
      search,
    );
    return ResponseUtil.paginated(data, meta);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one role by ID with full permissions' })
  async findOne(@Param('id') id: string) {
    return this.roleService.findOneDetail(id);
  }

  @Patch(':id')
  @UseGuards(SuperAdminGuard)
  @ApiOperation({
    summary: 'Update role name and/or permissions (Super Admin only)',
  })
  async update(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.roleService.updateRole(id, dto.name, dto.permissions);
  }

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  @ApiOperation({ summary: 'Delete a role (Super Admin only)' })
  async delete(@Param('id') id: string) {
    await this.roleService.deleteRole(id);
    return { message: 'Role deleted successfully' };
  }
}
