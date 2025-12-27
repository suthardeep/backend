import { NestFactory } from '@nestjs/core';
import { VendorModule } from './vendor.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(VendorModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1/vendor');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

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
  console.log(`   RabbitMQ RPC handled by API Gateway (vendor_rpc_queue)`);
}

void bootstrap();
