import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Section } from '../entities/section.entity';
import { CreateSectionDto, ContentConfigDto } from '../dto/create-section.dto';
import { ListSectionsQueryDto } from '../dto/update-section.dto';
import { SourceTypeEnum } from '../../../../common/src/enums/cms.enum';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';

@Injectable()
export class SectionService {
  constructor(
    @InjectRepository(Section)
    private readonly sectionRepository: Repository<Section>,
  ) {}

  async create(createSectionDto: CreateSectionDto): Promise<Section> {
    // Build actionAPI URL from contentConfig
    const actionApi = this.buildActionApi(createSectionDto.contentConfig);

    // Create section entity (MySQL will generate UUID)
    const section = this.sectionRepository.create({
      ...createSectionDto,
      actionApi,
      active: createSectionDto.active ?? true,
    });

    return this.sectionRepository.save(section);
  }

  async findById(id: string): Promise<Section> {
    const section = await this.sectionRepository.findOne({ where: { id } });

    if (!section) {
      throw new NotFoundException(`Section with ID ${id} not found`);
    }

    return section;
  }

  async findAllPaginated(query: ListSectionsQueryDto) {
    const currentPage = query.getCurrentPage();
    const {
      pageSize,
      sourceType,
      sectionType,
      active,
      search,
      sortByField,
      isAscending,
    } = query;

    const skip = PaginationHelper.getSkip(currentPage, pageSize ?? 10);
    const limit = PaginationHelper.normalizePageSize(pageSize ?? 10);

    const queryBuilder = this.sectionRepository.createQueryBuilder('section');

    // Apply filters
    if (sourceType) {
      queryBuilder.andWhere(
        "JSON_EXTRACT(section.contentConfig, '$.sourceType') = :sourceType",
        { sourceType },
      );
    }

    if (sectionType) {
      queryBuilder.andWhere('section.sectionType = :sectionType', {
        sectionType,
      });
    }

    if (active !== undefined) {
      queryBuilder.andWhere('section.active = :active', { active });
    }

    if (search) {
      queryBuilder.andWhere('section.title LIKE :search', {
        search: `%${search}%`,
      });
    }

    // Apply sorting
    if (sortByField) {
      queryBuilder.orderBy(
        `section.${sortByField}`,
        isAscending ? 'ASC' : 'DESC',
      );
    } else {
      // Default sorting
      queryBuilder.orderBy('section.createdAt', 'DESC');
    }

    const [data, totalRows] = await queryBuilder
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return PaginationHelper.buildResponse(
      data,
      currentPage,
      pageSize ?? 10,
      totalRows,
    );
  }

  async update(id: string, updateData: Partial<Section>): Promise<Section> {
    const section = await this.findById(id);

    // If contentConfig is updated, rebuild actionApi
    if (updateData.contentConfig) {
      const config = updateData.contentConfig as unknown as ContentConfigDto;
      updateData.actionApi = this.buildActionApi(config);
    }

    Object.assign(section, updateData);
    return this.sectionRepository.save(section);
  }

  async toggleActive(id: string, active: boolean): Promise<Section> {
    const section = await this.findById(id);
    section.active = active;
    return this.sectionRepository.save(section);
  }

  async delete(id: string): Promise<void> {
    const section = await this.findById(id);
    section.active = false;
    await this.sectionRepository.save(section);
  }

  async hardDelete(id: string): Promise<void> {
    const section = await this.findById(id);
    await this.sectionRepository.remove(section);
  }

  private buildActionApi(contentConfig: ContentConfigDto): string {
    const baseUrl = this.getBaseUrl(contentConfig.sourceType);

    if (contentConfig.selectionType === 'MANUAL') {
      if (
        !contentConfig.selectedItems ||
        contentConfig.selectedItems.length === 0
      ) {
        throw new Error('selectedItems is required for MANUAL selection');
      }
      const ids = contentConfig.selectedItems.map((item) => item.id).join(',');
      return `${baseUrl}?ids=${ids}`;
    }

    // Build from conditions - map to product API parameters
    const params = new URLSearchParams();

    contentConfig.conditions?.forEach((cond) => {
      // Map CMS field names to Product API parameter names
      switch (cond.field) {
        case 'category':
          // Category always uses categoryId regardless of operator
          params.append('categoryId', String(cond.value));
          break;

        case 'brand': {
          // Brand uses brandId for in/nin, brandName for contains
          if (cond.operator === 'in' || cond.operator === 'nin') {
            params.append('brandId', String(cond.value));
          } else if (cond.operator === 'contains') {
            params.append('brandName', String(cond.value));
          }
          break;
        }

        case 'price': {
          // Map price operators to priceMin/priceMax
          if (cond.operator === 'lt' || cond.operator === 'lte') {
            params.append('priceMax', String(cond.value));
          } else if (cond.operator === 'gt' || cond.operator === 'gte') {
            params.append('priceMin', String(cond.value));
          } else if (cond.operator === 'eq') {
            // For exact price, set both min and max
            params.append('priceMin', String(cond.value));
            params.append('priceMax', String(cond.value));
          }
          break;
        }

        case 'rating': {
          // Rating typically uses gte operator
          if (cond.operator === 'gte' || cond.operator === 'gt') {
            params.append('ratingMin', String(cond.value));
          }
          break;
        }

        case 'tags': {
          // Tags are comma-separated
          params.append('tags', String(cond.value));
          break;
        }

        case 'discount':
        case 'stock':
        case 'soldCount':
        case 'reviewCount': {
          // These fields are passed as-is with operator suffix for future support
          const key = `${cond.field}_${cond.operator}`;
          params.append(key, String(cond.value));
          break;
        }

        default: {
          // Unknown fields - pass as-is
          const defaultKey = `${cond.field}_${cond.operator}`;
          params.append(defaultKey, String(cond.value));
        }
      }
    });

    if (contentConfig.limit) {
      params.append('limit', contentConfig.limit.toString());
    }

    if (contentConfig.sort) {
      // Parse sort format: "fieldName_direction" -> "sortBy=fieldName&sortOrder=direction"
      const [sortField, sortDirection] = contentConfig.sort.split('_');
      if (sortField) {
        params.append('sortBy', sortField);
        if (sortDirection) {
          params.append('sortOrder', sortDirection);
        }
      }
    }

    return `${baseUrl}?${params.toString()}`;
  }

  private getBaseUrl(sourceType: SourceTypeEnum): string {
    const urlMap = {
      [SourceTypeEnum.PRODUCT]: '/api/v1/products/public/list',
      [SourceTypeEnum.CATEGORY]: '/api/v1/categories/public/tree',
      [SourceTypeEnum.UGC_USER]: '/api/v1/ugc/users',
      [SourceTypeEnum.UGC_REEL]: '/api/v1/ugc/reels',
      [SourceTypeEnum.BANNER]: '/api/v1/cms/banner/list/public',
    };
    return urlMap[sourceType];
  }
}
