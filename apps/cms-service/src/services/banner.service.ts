import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Banner } from '../entities/banner.entity';
import { CreateBannerDto } from '../dto/create-banner.dto';
import { UpdateBannerDto } from '../dto/update-banner.dto';
import {
  BannerListQueryDto,
  PublicBannerQueryDto,
  UpdateBannerRanksDto,
} from '../dto/banner-query.dto';
import { BannerTypeEnum } from '../../../../common/src/enums/cms.enum';
import { PaginationHelper } from '../../../../common/src/helpers/pagination.helper';

@Injectable()
export class BannerService {
  constructor(
    @InjectRepository(Banner)
    private readonly bannerRepository: Repository<Banner>,
  ) {}

  async create(createBannerDto: CreateBannerDto): Promise<Banner> {
    const isActive = createBannerDto.active ?? true;
    let rank: number | null = null;

    if (isActive) {
      rank = await this.getNextRank(createBannerDto.platform);
    }

    const banner = this.bannerRepository.create({
      title: createBannerDto.title,
      platform: createBannerDto.platform,
      bannerType: createBannerDto.bannerType || BannerTypeEnum.ORGANIC,
      screenType: createBannerDto.screenType,
      displayIndex: createBannerDto.displayIndex,
      stateIds: createBannerDto.stateIds,
      startTime: new Date(createBannerDto.startTime),
      endTime: new Date(createBannerDto.endTime),
      ratio: createBannerDto.ratio,
      roundness: createBannerDto.roundness,
      mediaUrl: createBannerDto.mediaUrl,
      mediaType: createBannerDto.mediaType || 'IMAGE',
      ctaConfig: createBannerDto.ctaConfig,
      note: createBannerDto.note,
      active: isActive,
      rank: rank ?? undefined,
    });

    return this.bannerRepository.save(banner);
  }

  async findById(id: string): Promise<Banner> {
    const banner = await this.bannerRepository.findOne({ where: { id } });

    if (!banner) {
      throw new NotFoundException(`Banner with ID ${id} not found`);
    }

    return banner;
  }

  async findAllPaginated(query: BannerListQueryDto) {
    const currentPage = query.getCurrentPage();
    const {
      pageSize,
      platform,
      bannerType,
      screenType,
      active,
      search,
      sortByField,
      isAscending,
    } = query;

    const skip = PaginationHelper.getSkip(currentPage, pageSize ?? 10);
    const limit = PaginationHelper.normalizePageSize(pageSize ?? 10);

    const queryBuilder = this.bannerRepository.createQueryBuilder('banner');

    // Apply filters
    if (platform) {
      queryBuilder.andWhere('banner.platform = :platform', { platform });
    }

    if (bannerType) {
      queryBuilder.andWhere('banner.bannerType = :bannerType', { bannerType });
    }

    if (screenType) {
      queryBuilder.andWhere('banner.screenType = :screenType', { screenType });
    }

    if (active !== undefined) {
      queryBuilder.andWhere('banner.active = :active', { active });
    }

    if (search) {
      queryBuilder.andWhere('banner.title LIKE :search', {
        search: `%${search}%`,
      });
    }

    // Apply sorting
    if (sortByField) {
      queryBuilder.orderBy(
        `banner.${sortByField}`,
        isAscending ? 'ASC' : 'DESC',
      );
    } else {
      // Default sorting
      queryBuilder
        .orderBy('banner.rank', 'ASC')
        .addOrderBy('banner.createdAt', 'DESC');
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

  async findPublicBanners(query: PublicBannerQueryDto): Promise<Banner[]> {
    const { platform, screenType, stateId } = query;
    const now = new Date();

    const queryBuilder = this.bannerRepository
      .createQueryBuilder('banner')
      .where('banner.active = :active', { active: true })
      .andWhere('banner.platform = :platform', { platform })
      .andWhere('banner.screenType = :screenType', { screenType })
      .andWhere('banner.startTime <= :now', { now })
      .andWhere('banner.endTime >= :now', { now });

    if (stateId) {
      // Check if stateIds is null (global) OR contains the stateId
      queryBuilder.andWhere(
        '(banner.stateIds IS NULL OR JSON_CONTAINS(banner.stateIds, :stateId))',
        { stateId: JSON.stringify(stateId) },
      );
    }

    return queryBuilder
      .orderBy('banner.displayIndex', 'ASC')
      .addOrderBy('banner.rank', 'ASC')
      .getMany();
  }

  async update(id: string, updateBannerDto: UpdateBannerDto): Promise<Banner> {
    const banner = await this.findById(id);

    const wasActive = banner.active;
    const willBeActive =
      updateBannerDto.active !== undefined ? updateBannerDto.active : wasActive;
    const currentRank = banner.rank;
    const currentPlatform = banner.platform;
    const newPlatform = updateBannerDto.platform || currentPlatform;

    let newRank: number | null = currentRank ?? null;

    // Handle active status change
    if (wasActive && !willBeActive) {
      // Deactivating: Set rank to null and reorder remaining banners
      newRank = null;
      if (currentRank !== null && currentRank !== undefined) {
        await this.reorderRanksAfterRemoval(currentPlatform, currentRank, id);
      }
    } else if (!wasActive && willBeActive) {
      // Activating: Assign next available rank
      newRank = await this.getNextRank(newPlatform);
    } else if (wasActive && willBeActive && currentPlatform !== newPlatform) {
      // Platform changed while staying active: reorder old platform and assign new rank
      if (currentRank !== null && currentRank !== undefined) {
        await this.reorderRanksAfterRemoval(currentPlatform, currentRank, id);
      }
      newRank = await this.getNextRank(newPlatform);
    }

    Object.assign(banner, updateBannerDto, { rank: newRank });
    return this.bannerRepository.save(banner);
  }

  async updateRanks(
    dto: UpdateBannerRanksDto,
  ): Promise<{ updated: number; failed: string[] }> {
    const { banners } = dto;
    const failed: string[] = [];
    let updated = 0;

    for (const bannerRank of banners) {
      try {
        const banner = await this.bannerRepository.findOne({
          where: { id: bannerRank.bannerId },
        });

        if (!banner) {
          failed.push(bannerRank.bannerId);
          continue;
        }

        banner.rank = bannerRank.rank;
        await this.bannerRepository.save(banner);
        updated++;
      } catch (error) {
        failed.push(bannerRank.bannerId);
      }
    }

    return { updated, failed };
  }

  async delete(id: string): Promise<{ success: boolean }> {
    const banner = await this.findById(id);

    if (!banner.active) {
      throw new BadRequestException('Banner is already deleted');
    }

    const currentRank = banner.rank;
    const currentPlatform = banner.platform;

    banner.active = false;
    banner.rank = null as any; // TypeORM allows null for nullable columns
    await this.bannerRepository.save(banner);

    // Reorder remaining banners
    if (currentRank !== null && currentRank !== undefined) {
      await this.reorderRanksAfterRemoval(currentPlatform, currentRank, id);
    }

    return { success: true };
  }

  // Private helper methods
  private async getNextRank(platform: string): Promise<number> {
    const count = await this.bannerRepository.count({
      where: { platform: platform as any, active: true },
    });
    return count + 1;
  }

  private async reorderRanksAfterRemoval(
    platform: string,
    removedRank: number,
    excludeBannerId: string,
  ): Promise<void> {
    const bannersToUpdate = await this.bannerRepository
      .createQueryBuilder('banner')
      .where('banner.platform = :platform', { platform })
      .andWhere('banner.active = :active', { active: true })
      .andWhere('banner.rank > :removedRank', { removedRank })
      .andWhere('banner.id != :excludeBannerId', { excludeBannerId })
      .getMany();

    for (const banner of bannersToUpdate) {
      if (banner.rank !== null && banner.rank !== undefined) {
        banner.rank = banner.rank - 1;
        await this.bannerRepository.save(banner);
      }
    }
  }
}
