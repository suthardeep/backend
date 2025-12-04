import { NestFactory } from '@nestjs/core';
import { MediaModule } from './media.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(MediaModule);

  app.setGlobalPrefix('api/v1/media');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, 
      whitelist: true, 
      forbidNonWhitelisted: true,
    }),
  );

  // Enable CORS for file uploads
  app.enableCors();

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
