import { NestFactory } from '@nestjs/core';
import { GatewayModule } from './gateway.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Express } from 'express';

import { AuthModule } from '../../auth-service/src/auth.module';
import { CustomerModule } from '../../customer-service/src/customer.module';
import { VendorModule } from '../../vendor-service/src/vendor.module';
import { AdminModule } from '../../admin-service/src/admin.module';
import { WarehouseModule } from '../../warehouse-service/src/warehouse.module';
import { CategoryModule } from '../../category-service/src/category.module';
import { MediaModule } from '../../media/src/media.module';
import { ProductModule } from '../../products/src/product.module';
import { getCorsConfig } from '../../../common/src/config/cors.config';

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
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'bearerAuth',
    )
    .build();
  // Modules to generate per-module docs for
  const modules = [
    { name: 'auth', module: AuthModule },
    { name: 'customer', module: CustomerModule },
    { name: 'vendor', module: VendorModule },
    { name: 'admin', module: AdminModule },
    { name: 'warehouse', module: WarehouseModule },
    { name: 'category', module: CategoryModule },
    { name: 'media', module: MediaModule },
    { name: 'products', module: ProductModule },
  ];

  const expressInstance = app.getHttpAdapter().getInstance() as Express;

  for (const m of modules) {
    try {
      const doc = SwaggerModule.createDocument(app, config, {
        include: [m.module],
      });

      /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
      (doc as any).security = (doc as any).security ?? [
        {
          bearerAuth: [],
        },
      ];
      (doc as any).components = (doc as any).components ?? {};
      /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

      SwaggerModule.setup(`api/docs/${m.name}`, app, doc);

      const jsonPath = `/api/docs/${m.name}/json`;
      expressInstance.get(jsonPath, (_req, res) => res.json(doc));
    } catch (err) {
      console.warn('Skipping swagger doc for module', m.name, String(err));
    }
  }

  try {
    const fullDoc = SwaggerModule.createDocument(app, config);

    /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
    (fullDoc as any).security = (fullDoc as any).security ?? [
      {
        bearerAuth: [],
      },
    ];
    (fullDoc as any).components = (fullDoc as any).components ?? {};
    /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

    SwaggerModule.setup('api/docs', app, fullDoc);
  } catch (err) {
    console.warn('Failed to create full gateway swagger doc:', String(err));
  }

  const port = process.env.GATEWAY_PORT || 3000;
  await app.listen(port);
  console.log(`API Gateway running on port ${port}`);
  console.log(`API Documentation: http://localhost:${port}/api/docs`);
}

void bootstrap();
