import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(AuthModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1/auth');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Auth Service')
    .setDescription('Aavak Authentication API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  // Remove auto-generated 'authorization' header parameters so Swagger uses the global Bearer authorize lock
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/auth/docs', app, document);

  const port = process.env.AUTH_PORT || 3005;
  await app.listen(port);
  console.log(`🔐 Auth Service running on port ${port}`);
}

void bootstrap();
