import {
  IsEmail,
  IsString,
  MinLength,
  IsEnum,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { WarehouseUserRole } from '../../../../common/src/enums';

export class CreateWarehouseUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  firstName: string;

  @IsString()
  @MinLength(2)
  lastName: string;

  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @IsEnum(WarehouseUserRole)
  role: WarehouseUserRole;
}
