import { NestFactory } from '@nestjs/core';
import { WarehouseModule } from './warehouse.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(WarehouseModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1/warehouse');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Warehouse Service')
    .setDescription('Aavak Warehouse Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/warehouse/docs', app, document);

  const port = process.env.WAREHOUSE_PORT || 3004;
  await app.listen(port);
  console.log(`🏭 Warehouse Service running on port ${port}`);
}

void bootstrap();
