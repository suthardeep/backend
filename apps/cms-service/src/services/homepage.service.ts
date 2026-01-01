import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Homepage } from '../entities/homepage.entity';
import { Section } from '../entities/section.entity';
import { CreateHomepageDto } from '../dto/create-homepage.dto';
import { UpdateHomepageDto } from '../dto/update-homepage.dto';
import {
  HomepageListQueryDto,
  HomepagePublicQueryDto,
} from '../dto/homepage-query.dto';
import { PlatformEnum } from '../../../../common/src/enums/cms.enum';
import { PaginationMetaDto } from '../../../../common/src/dto/pagination-response.dto';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';

@Injectable()
export class HomepageService {
  constructor(
    @InjectRepository(Homepage)
    private readonly homepageRepository: Repository<Homepage>,
    @InjectRepository(Section)
    private readonly sectionRepository: Repository<Section>,
  ) {}

  async create(createHomepageDto: CreateHomepageDto): Promise<Homepage> {
    // Check if trying to publish this homepage
    if (createHomepageDto.published) {
      // Auto-unpublish all other homepages for this platform
      await this.homepageRepository.update(
        {
          platform: createHomepageDto.platform,
          published: true,
        },
        { published: false },
      );
    }

    // Create new homepage
    const homepage = this.homepageRepository.create(createHomepageDto);
    return await this.homepageRepository.save(homepage);
  }

  async findAll(
    query: HomepageListQueryDto,
  ): Promise<{ data: Homepage[]; meta: PaginationMetaDto }> {
    const currentPage = query.getCurrentPage();
    const { pageSize = 20, platform, isActive, published, search } = query;

    const queryBuilder = this.homepageRepository.createQueryBuilder('homepage');

    if (platform) {
      queryBuilder.andWhere('homepage.platform = :platform', {
        platform,
      });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('homepage.isActive = :isActive', { isActive });
    }

    if (published !== undefined) {
      queryBuilder.andWhere('homepage.published = :published', { published });
    }

    if (search) {
      queryBuilder.andWhere(
        '(homepage.version LIKE :search OR homepage.versionName LIKE :search OR homepage.id LIKE :search)',
        { search: `%${search}%` },
      );
    }

    const skip = PaginationHelper.getSkip(currentPage, pageSize);

    queryBuilder
      .orderBy('homepage.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize);

    const [data, total] = await queryBuilder.getManyAndCount();

    const meta = PaginationHelper.buildMeta(
      currentPage,
      pageSize,
      total,
      data.length,
    );

    return { data, meta };
  }

  async findById(id: string): Promise<any> {
    const homepage = await this.homepageRepository.findOne({
      where: { id },
    });

    if (!homepage) {
      throw new NotFoundException(`Homepage with ID "${id}" not found`);
    }

    // Fetch sections by IDs
    const sectionEntities = await this.sectionRepository.findByIds(
      homepage.sections,
    );

    // Order sections and map to minimal data (id, title, subtitle)
    const sections = homepage.sections
      .map((id) => sectionEntities.find((s) => s.id === id))
      .filter((s) => s !== undefined)
      .map((section) => ({
        id: section.id,
        title: section.title,
        subtitle: section.subtitle,
      }));

    return {
      ...homepage,
      sections,
    };
  }

  async findPublic(query: HomepagePublicQueryDto): Promise<any> {
    const { platform } = query;

    // Find the one published homepage for this platform
    const homepage = await this.homepageRepository.findOne({
      where: {
        platform,
        published: true,
        isActive: true,
      },
    });

    if (!homepage) {
      throw new NotFoundException(
        `No published homepage found for platform "${platform}"`,
      );
    }

    // Return homepage with populated sections
    return this.populateSections(homepage);
  }

  private async populateSections(homepage: Homepage) {
    // Fetch sections by IDs
    const sectionEntities = await this.sectionRepository.findByIds(
      homepage.sections,
    );

    // Order sections according to the sections array
    const orderedSections = homepage.sections
      .map((id) => sectionEntities.find((s) => s.id === id))
      .filter((s) => s !== undefined);

    return {
      ...homepage,
      sections: orderedSections,
    };
  }

  async update(
    id: string,
    updateHomepageDto: UpdateHomepageDto,
  ): Promise<Homepage> {
    const homepage = await this.findById(id);

    // Check if setting published to true
    if (updateHomepageDto.published === true) {
      // Auto-unpublish all other homepages for this platform
      await this.homepageRepository.update(
        {
          platform: homepage.platform,
          published: true,
          id: Not(id), // Exclude current homepage
        },
        { published: false },
      );
    }

    // Update homepage
    Object.assign(homepage, updateHomepageDto);
    return await this.homepageRepository.save(homepage);
  }

  async delete(id: string): Promise<boolean> {
    const homepage = await this.findById(id);

    if (!homepage.isActive) {
      throw new BadRequestException('Homepage is already inactive');
    }

    // Soft delete by setting isActive to false and unpublishing
    await this.homepageRepository.update(
      { id },
      { isActive: false, published: false },
    );

    return true;
  }
}
