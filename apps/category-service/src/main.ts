import { NestFactory } from '@nestjs/core';
import { CategoryModule } from './category.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';
import { CategoryConfigDto } from './dto/category-config.dto';
import { CategorySearchDto } from './dto/category-search.dto';

async function bootstrap() {
  const app = await NestFactory.create(CategoryModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Category Service')
    .setDescription('Aavak Category Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [CategoryConfigDto, CategorySearchDto],
  });

  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.CATEGORY_PORT || 3007;
  await app.listen(port);
  console.log(`📦 Category Service running on port ${port}`);
  console.log(`   RabbitMQ RPC handled by API Gateway (category_rpc_queue)`);
}

void bootstrap();
