import { IsString, IsPhoneNumber, IsOptional } from 'class-validator';

export class SendOtpDto {
  @IsPhoneNumber('IN')
  phone: string;

  @IsOptional()
  @IsString()
  deviceId?: string;

  @IsOptional()
  @IsString()
  fcmToken?: string;
}
