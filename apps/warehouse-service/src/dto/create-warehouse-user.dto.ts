import {
  IsEmail,
  IsString,
  MinLength,
  IsEnum,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { WarehouseUserRole } from '../entities/warehouse-user.entity';

export class CreateWarehouseUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @IsEnum(WarehouseUserRole)
  role: WarehouseUserRole;
}
