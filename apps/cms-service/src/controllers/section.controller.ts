import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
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
import { SectionService } from '../services/section.service';
import { CreateSectionDto } from '../dto/create-section.dto';
import {
  ToggleActiveDto,
  ListSectionsQueryDto,
} from '../dto/update-section.dto';
import { Section } from '../entities/section.entity';

@ApiTags('CMS - Sections')
@Controller('section')
export class SectionController {
  constructor(private readonly sectionService: SectionService) {}

  @Post('create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new section (Admin)' })
  @ApiResponse({ status: 201, description: 'Section created successfully' })
  async create(@Body() createSectionDto: CreateSectionDto): Promise<Section> {
    return this.sectionService.create(createSectionDto);
  }

  @Get('list')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all sections with pagination (Admin)' })
  @ApiResponse({ status: 200, description: 'Sections retrieved successfully' })
  async list(@Query() query: ListSectionsQueryDto) {
    return this.sectionService.findAllPaginated(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get section by ID (Public)' })
  @ApiResponse({ status: 200, description: 'Section found' })
  @ApiResponse({ status: 404, description: 'Section not found' })
  async getById(@Param('id') id: string): Promise<Section> {
    return this.sectionService.findById(id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update section (Admin)' })
  @ApiResponse({ status: 200, description: 'Section updated successfully' })
  async update(
    @Param('id') id: string,
    @Body() updateData: CreateSectionDto,
  ): Promise<Section> {
    return this.sectionService.update(id, updateData);
  }

  @Patch(':id/toggle-active')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle section active status (Admin)' })
  @ApiResponse({ status: 200, description: 'Section status updated' })
  async toggleActive(
    @Param('id') id: string,
    @Body() toggleDto: ToggleActiveDto,
  ): Promise<Section> {
    return this.sectionService.toggleActive(id, toggleDto.active);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete section (Admin)' })
  @ApiResponse({ status: 200, description: 'Section deleted (deactivated)' })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    await this.sectionService.delete(id);
    return { message: 'Section deleted successfully' };
  }
}
