import { NestFactory } from '@nestjs/core';
import { GatewayModule } from './gateway.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(GatewayModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe());

  // Enable CORS with configuration from env
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Aavak API Gateway')
    .setDescription('Unified API for all Aavak services')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);

  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.GATEWAY_PORT || 3000;
  await app.listen(port);
  console.log(`API Gateway running on port ${port}`);
  console.log(`API Documentation: http://localhost:${port}/api/docs`);
}

void bootstrap();
