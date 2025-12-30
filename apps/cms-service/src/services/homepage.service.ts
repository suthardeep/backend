import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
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
  ) { }

  async create(createHomepageDto: CreateHomepageDto): Promise<Homepage> {
    // Check if version already exists
    const existingVersion = await this.homepageRepository.findOne({
      where: { version: createHomepageDto.version },
    });

    if (existingVersion) {
      throw new BadRequestException(
        `Version "${createHomepageDto.version}" already exists`,
      );
    }

    const isActive =
      createHomepageDto.active !== undefined ? createHomepageDto.active : true;

    // Create homepage
    const homepage = this.homepageRepository.create({
      ...createHomepageDto,
      active: isActive,
      status: 'PUBLISHED',
    });

    const savedHomepage = await this.homepageRepository.save(homepage);

    // Auto-unpublish other homepages based on stateId presence
    if (createHomepageDto.stateId) {
      // If creating homepage with stateId, unpublish all other homepages for that state+platform
      await this.homepageRepository.update(
        {
          stateId: createHomepageDto.stateId,
          platform: createHomepageDto.platform,
          id: savedHomepage.id,
        },
        {
          status: 'DRAFT',
          active: false,
        },
      );
    } else {
      // If creating homepage without stateId, unpublish all other homepages without stateId for that platform
      await this.homepageRepository
        .createQueryBuilder()
        .update(Homepage)
        .set({ status: 'DRAFT', active: false })
        .where('platform = :platform', {
          platform: createHomepageDto.platform,
        })
        .andWhere('stateId IS NULL')
        .andWhere('id != :id', { id: savedHomepage.id })
        .execute();
    }

    return savedHomepage;
  }

  async findAll(
    query: HomepageListQueryDto,
  ): Promise<{ data: Homepage[]; meta: PaginationMetaDto }> {
    const currentPage = query.getCurrentPage();
    const {
      pageSize = 20,
      platform,
      status,
      stateId,
      active,
      search,
    } = query;

    const queryBuilder = this.homepageRepository.createQueryBuilder('homepage');

    if (platform) {
      queryBuilder.andWhere('homepage.platform = :platform', {
        platform,
      });
    }

    if (status) {
      queryBuilder.andWhere('homepage.status = :status', { status });
    }

    if (stateId) {
      queryBuilder.andWhere('homepage.stateId = :stateId', { stateId });
    }

    if (active !== undefined) {
      queryBuilder.andWhere('homepage.active = :active', { active });
    }

    if (search) {
      queryBuilder.andWhere(
        '(homepage.version LIKE :search OR homepage.id LIKE :search)',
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

  async findById(id: string): Promise<Homepage> {
    const homepage = await this.homepageRepository.findOne({
      where: { id },
    });

    if (!homepage) {
      throw new NotFoundException(`Homepage with ID "${id}" not found`);
    }

    return homepage;
  }

  async findPublic(query: HomepagePublicQueryDto): Promise<any> {
    const { platform, stateId } = query;

    // Priority logic (FoodBoss pattern)
    // Try 1: Priority + No State + Published (global priority)
    let homepage = await this.homepageRepository.findOne({
      where: {
        platform,
        stateId: IsNull(),
        isPriority: true,
        status: 'PUBLISHED',
        active: true,
      },
    });

    if (homepage) {
      return this.populateSections(homepage);
    }

    // Try 2: Normal + State + Published (state-specific)
    if (stateId) {
      homepage = await this.homepageRepository.findOne({
        where: {
          platform,
          stateId,
          isPriority: false,
          status: 'PUBLISHED',
          active: true,
        },
      });

      if (homepage) {
        return this.populateSections(homepage);
      }
    }

    // Try 3: Normal + No State + Published (global fallback)
    homepage = await this.homepageRepository.findOne({
      where: {
        platform,
        stateId: IsNull(),
        isPriority: false,
        status: 'PUBLISHED',
        active: true,
      },
    });

    if (homepage) {
      return this.populateSections(homepage);
    }

    throw new NotFoundException(
      `No homepage configuration found for platform "${platform}"`,
    );
  }

  private async populateSections(homepage: Homepage) {
    // Fetch sections by IDs
    const sections = await this.sectionRepository.findByIds(homepage.sections);

    // Order sections according to the sections array
    const orderedSections = homepage.sections
      .map((id) => sections.find((s) => s.id === id))
      .filter((s) => s !== undefined);

    return {
      ...homepage,
      sectionsData: orderedSections,
    };
  }

  async update(
    id: string,
    updateHomepageDto: UpdateHomepageDto,
  ): Promise<Homepage> {
    const homepage = await this.findById(id);

    // If version is being updated, check uniqueness
    if (
      updateHomepageDto.version &&
      updateHomepageDto.version !== homepage.version
    ) {
      const existingVersion = await this.homepageRepository.findOne({
        where: { version: updateHomepageDto.version },
      });

      if (existingVersion) {
        throw new BadRequestException(
          `Version "${updateHomepageDto.version}" already exists`,
        );
      }
    }

    Object.assign(homepage, updateHomepageDto);
    return this.homepageRepository.save(homepage);
  }

  async delete(id: string): Promise<boolean> {
    const homepage = await this.findById(id);

    if (!homepage.active) {
      throw new BadRequestException('Homepage is already deleted');
    }

    await this.homepageRepository.update(
      { id },
      { active: false, status: 'DRAFT' },
    );

    return true;
  }
}
