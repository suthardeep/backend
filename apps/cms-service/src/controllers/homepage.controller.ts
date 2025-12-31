import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { HomepageService } from '../services/homepage.service';
import { CreateHomepageDto } from '../dto/create-homepage.dto';
import { UpdateHomepageDto } from '../dto/update-homepage.dto';
import {
  HomepageListQueryDto,
  HomepagePublicQueryDto,
} from '../dto/homepage-query.dto';

@Controller('homepage')
@ApiTags('homepage')
export class HomepageController {
  constructor(private readonly homepageService: HomepageService) {}

  @Post('create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create homepage configuration (Admin)' })
  async create(@Body() createHomepageDto: CreateHomepageDto) {
    return this.homepageService.create(createHomepageDto);
  }

  @Get('list')
  @ApiOperation({ summary: 'Get all homepage configurations (Admin)' })
  async findAll(@Query() query: HomepageListQueryDto) {
    return this.homepageService.findAll(query);
  }

  @Get('list/public')
  @ApiOperation({
    summary: 'Get active homepage configuration (Public)',
    description:
      'Returns the published homepage with populated sections for the specified platform',
  })
  async findPublic(@Query() query: HomepagePublicQueryDto) {
    return this.homepageService.findPublic(query);
  }

  @Get('details/:id')
  @ApiOperation({ summary: 'Get homepage by ID' })
  async findOne(@Param('id') id: string) {
    return this.homepageService.findById(id);
  }

  @Post('edit/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update homepage configuration (Admin)' })
  async update(
    @Param('id') id: string,
    @Body() updateHomepageDto: UpdateHomepageDto,
  ): Promise<unknown> {
    return this.homepageService.update(id, updateHomepageDto);
  }

  @Delete('delete/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete homepage (soft delete, Admin)' })
  async remove(@Param('id') id: string) {
    return this.homepageService.delete(id);
  }
}
