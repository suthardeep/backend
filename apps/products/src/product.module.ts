import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductReview } from './entities/product-review.entity';
import { PricingHistory } from './entities/pricing-history.entity';
import { ProductService } from './services/product.service';
import { ProductController } from './controllers/product.controller';
import { ProductAdminController } from './controllers/product-admin.controller';
import { PublicProductController } from './controllers/public-product.controller';
import { PublicProductService } from './services/public-product.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductVariant,
      ProductReview,
      PricingHistory,
    ]),
    // RabbitMQ Client for Vendor Service
    ClientsModule.register([
      {
        name: 'VENDOR_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [
            process.env.RABBITMQ_URL || 'amqp://aavak:aavak123@localhost:5672',
          ],
          queue: 'vendor_rpc_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  controllers: [
    ProductController,
    ProductAdminController,
    PublicProductController,
  ],
  providers: [ProductService, PublicProductService],
  exports: [ProductService, PublicProductService],
})
export class ProductModule {}
