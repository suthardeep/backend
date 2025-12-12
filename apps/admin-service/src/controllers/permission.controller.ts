import {
  Controller,
  Get,
  Param,
  UseGuards,
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PermissionService } from '../services/permission.service';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { HttpExceptionFilter } from '../../../../common/src/filters';

@ApiTags('Permissions')
@ApiBearerAuth('bearerAuth')
@Controller('permissions')
@UseGuards(JwtAuthGuard)
@UseInterceptors(TransformInterceptor)
@UseFilters(HttpExceptionFilter)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  @ApiOperation({ summary: 'Get all permissions' })
  async findAll() {
    return this.permissionService.findAll();
  }

  @Get('grouped')
  @ApiOperation({ summary: 'Group permissions by module' })
  async grouped() {
    return this.permissionService.getGroupedByModule();
  }

  @Get('module/:module')
  @ApiOperation({ summary: 'Get permissions for a module' })
  async findByModule(@Param('module') module: string) {
    return this.permissionService.findByModule(module);
  }
}
