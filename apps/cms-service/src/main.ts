import { NestFactory } from '@nestjs/core';
import { CmsModule } from './cms.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { getCorsConfig } from '../../../common/src/config/cors.config';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(CmsModule);
  const configService = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ transform: true }));

  // Enable CORS
  app.enableCors(getCorsConfig(configService));

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('CMS Service')
    .setDescription('Aavak Content Management System API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.CMS_PORT || 3008;
  await app.listen(port);
  console.log(`CMS Service running on port ${port}`);
}

void bootstrap();
