import { IsEmail, IsString, MinLength, IsEnum } from 'class-validator';
import { VendorStaffRole } from '../../../../common/src/enums';

export class CreateVendorStaffDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsEnum(VendorStaffRole)
  role: VendorStaffRole;
}
