import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { AavakUser } from '../../database/core/entities/aavak-user.entity';
import { Customer } from '../../database/customer/entities/customer.entity';
import { CustomerModule } from '../customer/customer.module';

@Module({
  imports: [TypeOrmModule.forFeature([AavakUser, Customer]), CustomerModule],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
