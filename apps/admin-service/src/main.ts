import { NestFactory } from '@nestjs/core';
import { AdminModule } from './admin.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { removeAuthorizationHeaders } from '../../../common/src/utils/swagger.utils';

async function bootstrap() {
  const app = await NestFactory.create(AdminModule);

  app.setGlobalPrefix('api/v1/admin');
  app.useGlobalPipes(new ValidationPipe());

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Admin Service')
    .setDescription('Aavak Admin Management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  // Remove auto-generated 'authorization' header parameters so Swagger uses the global Bearer authorize lock
  removeAuthorizationHeaders(document);
  SwaggerModule.setup('api/admin/docs', app, document);

  const port = process.env.ADMIN_PORT || 3003;
  await app.listen(port);
  console.log(`👑 Admin Service running on port ${port}`);
}

void bootstrap();
