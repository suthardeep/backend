import { NestFactory } from '@nestjs/core';
import { MediaModule } from './media.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';

async function bootstrap() {
  const app = await NestFactory.create(MediaModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1/media');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Media Service')
    .setDescription('Aavak Media Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/media/docs', app, document);

  const port = process.env.MEDIA_PORT || 3006;
  await app.listen(port);
  console.log(`=� Media Service running on port ${port}`);
}

void bootstrap();
