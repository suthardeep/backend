import { NestFactory } from '@nestjs/core';
import { CustomerModule } from './customer.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(CustomerModule);

  app.setGlobalPrefix('api/v1/customer');
  app.useGlobalPipes(new ValidationPipe());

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
