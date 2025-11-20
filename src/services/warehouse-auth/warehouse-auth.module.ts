import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { WarehouseUser } from '../../database/warehouse/entities/warehouse-user.entity';
import { Warehouse } from '../../database/warehouse/entities/warehouse.entity';
import { WarehouseAuthService } from './warehouse-auth.service';
import { WarehouseAuthController } from './warehouse-auth.controller';
import { CustomJwtService } from '../../common/auth/jwt.service';
import { JwtStrategy } from '../../common/strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([WarehouseUser, Warehouse]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'aavak-secret-key-change-in-production',
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [WarehouseAuthController],
  providers: [WarehouseAuthService, CustomJwtService, JwtStrategy],
  exports: [WarehouseAuthService],
})
export class WarehouseAuthModule {}
