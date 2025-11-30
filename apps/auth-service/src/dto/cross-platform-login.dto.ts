import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CrossPlatformLoginDto {
  @ApiProperty({ example: 'aavak-retail' })
  @IsString()
  sourceApp: string;

  @ApiProperty({ example: 'aavak-vendor' })
  @IsString()
  targetApp: string;

  @ApiProperty({ example: 'a1b2c3d4e5f6...' })
  @IsString()
  hashToken: string;

  @ApiProperty({ required: false, example: 'device123' })
  @IsOptional()
  @IsString()
  deviceId?: string;
}
