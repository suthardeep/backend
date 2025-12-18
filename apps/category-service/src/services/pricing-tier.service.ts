import {
    Injectable,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PricingTier, ChargeType } from '../entities/pricing-tier.entity';
import { CategoryConfig } from '../entities/category-config.entity';
import { CreatePricingTierDto } from '../dto/create-pricing-tier.dto';
import { UpdatePricingTierDto } from '../dto/update-pricing-tier.dto';
import { PricingTierResponseDto } from '../dto/pricing-tier-response.dto';

@Injectable()
export class PricingTierService {
    constructor(
        @InjectRepository(PricingTier)
        private readonly tierRepo: Repository<PricingTier>,
        @InjectRepository(CategoryConfig)
        private readonly configRepo: Repository<CategoryConfig>,
    ) { }

    async create(dto: CreatePricingTierDto): Promise<PricingTierResponseDto> {
        // Check for duplicate name
        const existing = await this.tierRepo.findOne({
            where: { name: dto.name },
        });

        if (existing) {
            throw new ConflictException(
                'Pricing tier with this name already exists',
            );
        }

        const tier = this.tierRepo.create({
            ...dto,
            aavakCoins: dto.aavakCoins ?? 0,
            aavakCoinsType: dto.aavakCoinsType ?? ChargeType.PERCENTAGE,
        });

        const saved = await this.tierRepo.save(tier);
        return this.mapToResponseDto(saved);
    }

    async findAll(): Promise<PricingTierResponseDto[]> {
        const tiers = await this.tierRepo.find({
            order: { createdAt: 'DESC' },
        });

        return tiers.map((tier) => this.mapToResponseDto(tier));
    }

    async findOne(id: string): Promise<PricingTierResponseDto> {
        const tier = await this.tierRepo.findOne({
            where: { id },
        });

        if (!tier) {
            throw new NotFoundException('Pricing tier not found');
        }

        return this.mapToResponseDto(tier);
    }

    async update(
        id: string,
        dto: UpdatePricingTierDto,
    ): Promise<PricingTierResponseDto> {
        const tier = await this.tierRepo.findOne({
            where: { id },
        });

        if (!tier) {
            throw new NotFoundException('Pricing tier not found');
        }

        // Check for duplicate name if name is being changed
        if (dto.name && dto.name !== tier.name) {
            const existing = await this.tierRepo.findOne({
                where: { name: dto.name },
            });

            if (existing) {
                throw new ConflictException(
                    'Pricing tier with this name already exists',
                );
            }
        }

        Object.assign(tier, dto);
        const updated = await this.tierRepo.save(tier);
        return this.mapToResponseDto(updated);
    }

    async delete(id: string): Promise<void> {
        const tier = await this.tierRepo.findOne({
            where: { id },
        });

        if (!tier) {
            throw new NotFoundException('Pricing tier not found');
        }

        // Check if tier is being used in any category config
        const usageCount = await this.configRepo.count({
            where: { pricingTierId: id },
        });

        if (usageCount > 0) {
            throw new BadRequestException(
                `Cannot delete tier. It is being used in ${usageCount} category configuration(s)`,
            );
        }

        await this.tierRepo.remove(tier);
    }

    private mapToResponseDto(tier: PricingTier): PricingTierResponseDto {
        return {
            id: tier.id,
            name: tier.name,
            platformCharges: Number(tier.platformCharges),
            platformChargesType: tier.platformChargesType,
            closingFee: Number(tier.closingFee),
            closingFeeType: tier.closingFeeType,
            referralFee: Number(tier.referralFee),
            referralFeeType: tier.referralFeeType,
            aavakCoins: Number(tier.aavakCoins),
            aavakCoinsType: tier.aavakCoinsType,
            createdAt: tier.createdAt,
            updatedAt: tier.updatedAt,
        };
    }
}
