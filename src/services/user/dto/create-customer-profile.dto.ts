import { IsOptional, IsString, IsEmail } from 'class-validator';

export class CreateCustomerProfileDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  fullName?: string;
}
