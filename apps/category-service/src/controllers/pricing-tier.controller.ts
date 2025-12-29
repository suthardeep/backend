import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PricingTierService } from '../services/pricing-tier.service';
import {
  CreatePricingTierDto,
  UpdatePricingTierDto,
} from '../dto/pricing-tier.dto';
import { JwtAuthGuard } from '../../../../common/src/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../../../common/src';
import { TransformInterceptor } from '../../../../common/src/interceptors';
import { PaginationQueryDto } from '../../../../common/src';

@ApiTags('Pricing Tiers')
@ApiBearerAuth('bearerAuth')
@Controller('categories/pricing-tiers')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TransformInterceptor)
export class PricingTierController {
  constructor(private readonly pricingTierService: PricingTierService) {}

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Create pricing tier' })
  async create(@Body() dto: CreatePricingTierDto) {
    return this.pricingTierService.create(dto);
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Get all pricing tiers' })
  async getAll(@Query() query: PaginationQueryDto): Promise<unknown> {
    const result = (await this.pricingTierService.findAll(
      query.page || 1,
      query.pageSize || 20,
      query.search,
    )) as unknown;
    return {
      data: (result as Record<string, unknown>).data,
      meta: (result as Record<string, unknown>).meta,
    };
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Get pricing tier by ID' })
  async getById(@Param('id') id: string) {
    return this.pricingTierService.findOne(id);
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update pricing tier' })
  async update(@Param('id') id: string, @Body() dto: UpdatePricingTierDto) {
    return this.pricingTierService.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Delete pricing tier' })
  async delete(@Param('id') id: string) {
    return this.pricingTierService.delete(id);
  }
}
