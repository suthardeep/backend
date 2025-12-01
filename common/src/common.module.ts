import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { CustomJwtService } from './auth/jwt.service';
import { SsoClientService } from './services/sso-client.service';
import { SsoJwtStrategy } from './strategies/sso-jwt.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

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
  providers: [CustomJwtService, SsoClientService, SsoJwtStrategy, JwtStrategy],
  exports: [CustomJwtService, SsoClientService, SsoJwtStrategy, JwtStrategy, JwtModule],
})
export class CommonModule {}