import { IsEmail, IsString, MinLength, IsEnum, IsUUID } from 'class-validator';
import { WarehouseUserRole } from '../../../database/warehouse/entities/warehouse-user.entity';

export class CreateWarehouseUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsUUID()
  warehouseId: string;

  @IsEnum(WarehouseUserRole)
  role: WarehouseUserRole;
}
