import { IsEmail, IsString, MinLength } from 'class-validator';

export class WarehouseLoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
