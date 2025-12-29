import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

// Entities
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';

// Controllers
import { CartController } from './controllers/cart.controller';

// Services
import { CartService } from './services/cart.service';
import { ProductRpcService } from './integration/product-rpc.service';

// Repositories
import { CartRepository } from './repositories/cart.repository';

// Common Module
import { CommonModule } from '../../../common/src/common.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forFeature([Cart, CartItem]),
    CommonModule,
    ClientsModule.register([
      {
        name: 'PRODUCT_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
          queue: 'product_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  controllers: [CartController],
  providers: [CartService, CartRepository, ProductRpcService],
  exports: [CartService, CartRepository],
})
export class CartModule {}
