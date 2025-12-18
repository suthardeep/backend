import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class VendorVerifyOtpDto {
  @ApiProperty({
    description: 'Phone number used for OTP',
    example: '+919876543210',
  })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    description: 'OTP code received',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  otp: string;
}

// Re-export RefreshTokenDto from common to avoid duplication
export { RefreshTokenDto } from '../../../../common/src/dto/refresh-token.dto';
