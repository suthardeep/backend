import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { Customer } from '../../database/customer/entities/customer.entity';
import { CustomerModule } from '../customer/customer.module';
import { SsoClientService } from '../sso/sso-client.service';

@Module({
  imports: [TypeOrmModule.forFeature([Customer]), CustomerModule],
  providers: [UserService, SsoClientService],
  exports: [UserService],
})
export class UserModule {}
