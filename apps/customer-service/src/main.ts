import { NestFactory } from '@nestjs/core';
import { CustomerModule } from './customer.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(CustomerModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1/customer');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Customer Service')
    .setDescription('Aavak Customer Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/customer/docs', app, document);

  const port = process.env.CUSTOMER_PORT || 3001;
  await app.listen(port);
  console.log(`🛍️ Customer Service running on port ${port}`);
}

void bootstrap();
