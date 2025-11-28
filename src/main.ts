import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Enable CORS
  app.enableCors({
    origin: configService.get<string>('app.corsOrigin'),
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('Aavak Platform API')
    .setDescription(
      'Multi-role authentication and management API for Aavak Platform',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag(
      'Authentication',
      'Customer & Vendor OTP-based authentication (Keycloak)',
    )
    .addTag('Admin', 'Admin user management and authentication')
    .addTag('Warehouse', 'Warehouse management and authentication')
    .addTag('Vendor Staff', 'Vendor staff management and authentication')
    .addTag('Profiles', 'User profile management')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = configService.get<number>('app.port')!;
  await app.listen(port);

  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`API Documentation: http://localhost:${port}/api/docs`);
}
void bootstrap();
