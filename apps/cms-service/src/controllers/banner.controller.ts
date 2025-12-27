import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { BannerService } from '../services/banner.service';
import { Banner } from '../entities/banner.entity';
import { CreateBannerDto } from '../dto/create-banner.dto';
import { UpdateBannerDto } from '../dto/update-banner.dto';
import {
  BannerListQueryDto,
  PublicBannerQueryDto,
  UpdateBannerRanksDto,
} from '../dto/banner-query.dto';

@Controller('banner')
@ApiTags('banner')
export class BannerController {
  constructor(private readonly bannerService: BannerService) {}

  @Post('create')
  @ApiOperation({ summary: 'Create banner' })
  @ApiResponse({
    status: 201,
    description: 'Banner created successfully',
    type: Banner,
  })
  @ApiBearerAuth()
  async create(@Body() createBannerDto: CreateBannerDto): Promise<Banner> {
    return this.bannerService.create(createBannerDto);
  }

  @Get('list')
  @ApiOperation({ summary: 'Get banner list (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Banner list retrieved successfully',
  })
  async list(@Query() query: BannerListQueryDto) {
    return this.bannerService.findAllPaginated(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get banner by ID' })
  @ApiResponse({
    status: 200,
    description: 'Banner retrieved successfully',
    type: Banner,
  })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  async findOne(@Param('id') id: string): Promise<Banner> {
    return this.bannerService.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update banner' })
  @ApiResponse({
    status: 200,
    description: 'Banner updated successfully',
    type: Banner,
  })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  @ApiBearerAuth()
  async update(
    @Param('id') id: string,
    @Body() updateBannerDto: UpdateBannerDto,
  ): Promise<Banner> {
    return this.bannerService.update(id, updateBannerDto);
  }

  @Post('list/public')
  @ApiOperation({
    summary: 'Get public banners (filtered by platform, state, time)',
  })
  @ApiResponse({
    status: 200,
    description: 'Public banners retrieved successfully',
    type: [Banner],
  })
  async listPublic(@Body() query: PublicBannerQueryDto): Promise<Banner[]> {
    return this.bannerService.findPublicBanners(query);
  }

  @Post('update-ranks')
  @ApiOperation({ summary: 'Update banner ranks (bulk)' })
  @ApiResponse({ status: 200, description: 'Ranks updated successfully' })
  @ApiBearerAuth()
  async updateRanks(@Body() dto: UpdateBannerRanksDto) {
    return this.bannerService.updateRanks(dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete banner (soft delete)' })
  @ApiResponse({ status: 200, description: 'Banner deleted successfully' })
  @ApiResponse({ status: 404, description: 'Banner not found' })
  @ApiBearerAuth()
  async delete(@Param('id') id: string) {
    return this.bannerService.delete(id);
  }
}
