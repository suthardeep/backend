import { IsString, IsPhoneNumber, Length, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber('IN')
  phone: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp: string;

  @ApiProperty({ required: false, example: 'device123' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiProperty({ required: false, example: 'fcm_token_here' })
  @IsOptional()
  @IsString()
  fcmToken?: string;

  @ApiProperty({
    required: false,
    example: 'John Doe',
    description: 'Full name for new users',
  })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiProperty({ required: false, example: 'REF123' })
  @IsOptional()
  @IsString()
  referralCode?: string;

  @ApiProperty({
    required: false,
    example: 'android',
    description: 'Platform identifier (optional, not used in verification)',
  })
  @IsOptional()
  @IsString()
  platform?: string;

}
