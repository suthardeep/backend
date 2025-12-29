import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import type { INestApplication, Type } from '@nestjs/common';

import { GatewayModule } from './gateway.module';
import { AuthModule } from '../../auth-service/src/auth.module';
import { CustomerModule } from '../../customer-service/src/customer.module';
import { VendorModule } from '../../vendor-service/src/vendor.module';
import { AdminModule } from '../../admin-service/src/admin.module';
import { WarehouseModule } from '../../warehouse-service/src/warehouse.module';
import { CategoryModule } from '../../category-service/src/category.module';
import { MediaModule } from '../../media/src/media.module';
import { ProductModule } from '../../products/src/product.module';
import { CmsModule } from '../../cms-service/src/cms.module';
import { CartModule } from '../../cart/src/cart.module';
import { AddressModule } from '../../address-service/src/address.module';
import { getCorsConfig } from '../../../common/src/config/cors.config';

interface ServiceConfig {
  name: string;
  module: Type<any>;
  title: string;
  description: string;
}

const SERVICES: ServiceConfig[] = [
  {
    name: 'auth',
    module: AuthModule,
    title: 'Auth Service',
    description: 'Authentication and authorization endpoints',
  },
  {
    name: 'customer',
    module: CustomerModule,
    title: 'Customer Service',
    description: 'Customer management endpoints',
  },
  {
    name: 'vendor',
    module: VendorModule,
    title: 'Vendor Service',
    description: 'Vendor management endpoints',
  },
  {
    name: 'admin',
    module: AdminModule,
    title: 'Admin Service',
    description: 'Admin management endpoints',
  },
  {
    name: 'warehouse',
    module: WarehouseModule,
    title: 'Warehouse Service',
    description: 'Warehouse management endpoints',
  },
  {
    name: 'category',
    module: CategoryModule,
    title: 'Category Service',
    description: 'Category management endpoints',
  },
  {
    name: 'media',
    module: MediaModule,
    title: 'Media Service',
    description: 'Media management endpoints',
  },
  {
    name: 'products',
    module: ProductModule,
    title: 'Product Service',
    description: 'Product management endpoints',
  },
  {
    name: 'cms',
    module: CmsModule,
    title: 'CMS Service',
    description: 'Content Management System endpoints',
  },
  {
    name: 'cart',
    module: CartModule,
    title: 'Cart Service',
    description: 'Shopping cart management endpoints',
  },
  {
    name: 'address',
    module: AddressModule,
    title: 'Address Service',
    description: 'Customer address management endpoints',
  },
];

function setupSwaggerDocs(app: INestApplication, port: string | number): void {
  const baseConfig = new DocumentBuilder().setVersion('1.0').addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    },
    'bearerAuth',
  );

  // Setup individual service
  SERVICES.forEach(({ name, module, title, description }) => {
    const config = baseConfig
      .setTitle(title)
      .setDescription(description)
      .build();

    const document = SwaggerModule.createDocument(app, config, {
      include: [module],
    });

    SwaggerModule.setup(`api/docs/${name}`, app, document);
  });

  // Setup unified docs
  const unifiedConfig = baseConfig
    .setTitle('Aavak API Gateway')
    .setDescription('Unified API for all Aavak services')
    .build();

  const unifiedDocument = SwaggerModule.createDocument(app, unifiedConfig);
  SwaggerModule.setup('api/docs', app, unifiedDocument);

  // Log all available docs
  console.log(`API Documentation:`);
  console.log(`Services: http://localhost:${port}/api/docs`);
  SERVICES.forEach(({ name }) => {
    console.log(
      `   → ${name.charAt(0).toUpperCase() + name.slice(1)}: http://localhost:${port}/api/docs/${name}`,
    );
  });
}

async function bootstrap() {
  const app = await NestFactory.create(GatewayModule);
  const configService = app.get(ConfigService);

  // Enable graceful shutdown
  app.enableShutdownHooks();

  // Global configuration
  app.setGlobalPrefix('api/v1');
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
  app.enableCors(getCorsConfig(configService));

  // Setup Swagger documentation
  const port = configService.get<string>('gateway.port') || 3000;
  setupSwaggerDocs(app, port);

  // Add RabbitMQ microservices as hybrid app
  // Category RPC Queue
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [configService.get('rabbitmq.url')],
      queue: 'category_rpc_queue',
      queueOptions: {
        durable: true,
      },
    },
  });

  // Vendor RPC Queue
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [configService.get('rabbitmq.url')],
      queue: 'vendor_rpc_queue',
      queueOptions: {
        durable: true,
      },
    },
  });

  // Start all microservices
  await app.startAllMicroservices();
  console.log('🐰 RabbitMQ microservices listening on:');
  console.log('   → category_rpc_queue');
  console.log('   → vendor_rpc_queue');

  // Start HTTP server
  await app.listen(port);
  console.log(`API Gateway running on port ${port}\n`);
}

void bootstrap();
