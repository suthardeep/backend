import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { CustomJwtService } from './auth/jwt.service';
import { SsoClientService } from './services/sso-client.service';
import { EmailService } from './services/email.service';
import { SsoJwtStrategy } from './strategies/sso-jwt.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { SsoJwtAuthGuard } from './guards/sso-jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { FlexibleAuthGuard } from './guards/flexible-auth.guard';

@Global()
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'fallback-secret-key',
        signOptions: { expiresIn: '1h' },
      }),
    }),
  ],
  providers: [CustomJwtService, SsoClientService, EmailService, SsoJwtStrategy, JwtStrategy, JwtAuthGuard, SsoJwtAuthGuard, AdminGuard, FlexibleAuthGuard],
  exports: [CustomJwtService, SsoClientService, EmailService, SsoJwtStrategy, JwtStrategy, JwtModule, JwtAuthGuard, SsoJwtAuthGuard, AdminGuard, FlexibleAuthGuard],
})
export class CommonModule {}