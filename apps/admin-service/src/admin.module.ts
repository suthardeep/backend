import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { CommonModule } from '../../../common/src/common.module';

// Controllers
import { AdminAuthController } from './controllers/admin-auth.controller';
import { RoleController } from './controllers/role.controller';
import { AdminUserController } from './controllers/admin-user.controller';

// Services
import { AdminAuthService } from './services/admin-auth.service';
import { RoleService } from './services/role.service';
import { AdminUserService } from './services/admin-user.service';

// Entities
import { AdminUser } from './entities/admin-user.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    HttpModule,
    TypeOrmModule.forFeature([AdminUser, Role, Permission, RolePermission]),
    CommonModule,
  ],
  controllers: [
    AdminAuthController,
    RoleController,
    AdminUserController,
  ],
  providers: [
    AdminAuthService,
    RoleService,
    AdminUserService,
  ],
  exports: [AdminAuthService, RoleService, AdminUserService],
})
export class AdminModule { }
