// apps/media/src/dto/my-media-filter.dto.ts
import { IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';

export class MyMediaFilterDto extends PaginationQueryDto {
    @ApiProperty({
        required: false,
        description: 'Filter by group/folder name',
    })
    @IsOptional()
    @IsString()
    group?: string;

    @ApiProperty({
        required: false,
        description: 'Search by file name or original name',
    })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiHideProperty()
    @IsOptional()
    @IsString()
    fetchAll?: string;
}
