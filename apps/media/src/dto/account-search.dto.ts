// apps/media/src/dto/account-search.dto.ts
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../common/src/dto/pagination-query.dto';
import { PlatformType } from '../../../../common/src/enums/platform-type.enum';

export class AccountSearchDto extends PaginationQueryDto {
  @ApiProperty({
    required: false,
    type: String,
    example: 'john',
    description: 'Search by vendor name or email',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    required: false,
    enum: PlatformType,
    description: 'Platform type filter',
  })
  @IsOptional()
  @IsEnum(PlatformType)
  platformType?: PlatformType;
}
