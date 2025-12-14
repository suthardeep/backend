import { ApiProperty } from '@nestjs/swagger';

export class SendOtpResponseDto {
  @ApiProperty({
    example: 'OTP sent successfully to your phone number',
    description: 'Response message',
  })
  message: string;

  @ApiProperty({
    example: '+919999999999',
    description: 'Phone number to which OTP was sent',
  })
  phone: string;

  @ApiProperty({
    example: false,
    description: 'Whether this is a new user registration',
  })
  isNewUser: boolean;

  @ApiProperty({
    example: 300,
    description: 'OTP expiration time in seconds',
  })
  expiresIn: number;
}
