import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { ConfigService } from '@nestjs/config';

export function getCorsConfig(configService: ConfigService): CorsOptions {
  const corsOrigins = configService.get<string[]>('app.corsOrigins') || ['*'];

  return {
    origin: corsOrigins.length === 1 && corsOrigins[0] === '*' ? '*' : corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: corsOrigins[0] !== '*', // Only allow credentials if not using wildcard
  };
}

export class CorsConfigService {
  constructor(private configService: ConfigService) {}

  getCorsOptions(): CorsOptions {
    return getCorsConfig(this.configService);
  }
}
