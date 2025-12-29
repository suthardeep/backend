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

// New services - Refactored
import { SkuGeneratorService } from './helpers/sku-generator.service';
import { PriceCalculatorService } from './helpers/price-calculator.service';
import { ProductTransformerService } from './helpers/product-transformer.service';
import { VendorRpcService } from './integration/vendor-rpc.service';
import { ProductRepository } from './repositories/product.repository';
import { VariantRepository } from './repositories/variant.repository';
import { ProductVariantService } from './services/product-variant.service';
import { ProductApprovalService } from './services/product-approval.service';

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
  providers: [
    // Core services
    ProductService,
    PublicProductService,

    // Business services
    ProductVariantService,
    ProductApprovalService,

    // Helpers
    SkuGeneratorService,
    PriceCalculatorService,
    ProductTransformerService,

    // Repositories
    ProductRepository,
    VariantRepository,

    // Integration
    VendorRpcService,
  ],
  exports: [ProductService, PublicProductService],
})
export class ProductModule {}
