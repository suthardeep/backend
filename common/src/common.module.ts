import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { CustomJwtService } from './auth/jwt.service';
import { SsoClientService } from './services/sso-client.service';
import { EmailService } from './services/email.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { KeycloakStrategy } from './strategies/keycloak.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { WarehouseGuard } from './guards/warehouse.guard';
import { VendorGuard } from './guards/vendor.guard';
import { CustomerGuard } from './guards/customer.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RolesGuard } from './guards/roles.guard';
import { WarehouseAdminGuard } from './guards/warehouse-admin.guard';
import { SuperAdminGuard } from './guards/super-admin.guard';
import { UserContextService } from './services/user-context.service';
import { TransformInterceptor } from './interceptors/transform.interceptor';

@Global()
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') || 'aavak-secret-key',
        signOptions: {
          expiresIn: (configService.get<string>('jwt.expiresIn') || '24h') as any
        },
      }),
    }),
  ],
  providers: [
    // Services
    CustomJwtService,
    SsoClientService,
    EmailService,
    UserContextService,

    // Strategies
    JwtStrategy,
    KeycloakStrategy,

    // Guards
    JwtAuthGuard,
    AdminGuard,
    WarehouseGuard,
    VendorGuard,
    CustomerGuard,
    PermissionsGuard,
    RolesGuard,
    WarehouseAdminGuard,
    SuperAdminGuard,

    // Interceptors
    TransformInterceptor,
  ],
  exports: [
    // Services
    CustomJwtService,
    SsoClientService,
    EmailService,
    UserContextService,

    // Strategies
    JwtStrategy,
    KeycloakStrategy,
    JwtModule,

    // Guards
    JwtAuthGuard,
    AdminGuard,
    WarehouseGuard,
    VendorGuard,
    CustomerGuard,
    PermissionsGuard,
    RolesGuard,
    WarehouseAdminGuard,
    SuperAdminGuard,

    // Interceptors
    TransformInterceptor,
  ],
})
export class CommonModule { }