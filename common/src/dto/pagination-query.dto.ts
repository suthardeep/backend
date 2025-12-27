import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max, IsString, IsBoolean } from 'class-validator';

export class PaginationQueryDto {
    @ApiProperty({
        description: 'Page number (1-indexed) - DEPRECATED: Use currentPage instead',
        example: 1,
        required: false,
        default: 1,
        minimum: 1,
        deprecated: true,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @ApiProperty({
        description: 'Current page number (1-indexed)',
        example: 1,
        required: false,
        default: 1,
        minimum: 1,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    currentPage?: number;

    @ApiProperty({
        description: 'Number of items per page',
        example: 10,
        required: false,
        default: 10,
        minimum: 1,
        maximum: 100,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    pageSize?: number = 10;

    @ApiProperty({
        description: 'Search query',
        required: false,
    })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiProperty({
        description: 'Field to sort by (e.g., createdAt, name, price)',
        example: 'createdAt',
        required: false,
    })
    @IsOptional()
    @IsString()
    sortByField?: string;

    @ApiProperty({
        description: 'Sort direction: true for ascending (A-Z, 0-9), false for descending (Z-A, 9-0)',
        example: false,
        required: false,
        default: false,
    })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isAscending?: boolean = false;

    /**
     * Get the current page number with migration support
     * Prefers currentPage if provided, falls back to page for backward compatibility
     * @returns Current page number (1-indexed)
     */
    getCurrentPage(): number {
        return this.currentPage ?? this.page ?? 1;
    }
}
