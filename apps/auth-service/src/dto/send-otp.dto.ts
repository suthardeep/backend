import { IsString, IsPhoneNumber, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendOtpDto {
  @ApiProperty({
    description: 'Phone number in E.164 format for India',
    example: '+919999999999',
  })
  @IsPhoneNumber('IN')
  phone: string;

  @ApiPropertyOptional({
    description: 'Optional device identifier',
  })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({
    description: 'Optional Firebase Cloud Messaging token',
  })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}
