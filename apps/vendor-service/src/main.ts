import { NestFactory } from '@nestjs/core';
import { VendorModule } from './vendor.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(VendorModule);

  app.setGlobalPrefix('api/v1/vendor');
  app.useGlobalPipes(new ValidationPipe());

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Vendor Service')
    .setDescription('Aavak Vendor Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/vendor/docs', app, document);

  const port = process.env.VENDOR_PORT || 3002;
  await app.listen(port);
  console.log(`🏪 Vendor Service running on port ${port}`);
}

void bootstrap();
