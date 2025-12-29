import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

export interface ProductInfo {
  id: string;
  name: string;
  image?: string;
  price: number;
  vendorId: string;
  inStock: boolean;
}

@Injectable()
export class ProductRpcService {
  private readonly logger = new Logger(ProductRpcService.name);

  constructor(
    @Inject('PRODUCT_SERVICE') private readonly productClient: ClientProxy,
  ) {}

  async getProductsByIds(
    productIds: string[],
  ): Promise<Map<string, ProductInfo>> {
    if (productIds.length === 0) return new Map();

    try {
      const products = await firstValueFrom<unknown>(
        this.productClient
          .send('get-products-by-ids', { ids: productIds })
          .pipe(timeout(5000)),
      );

      const productMap = new Map<string, ProductInfo>();
      const productArray = products as Array<{
        id?: string;
        name?: string;
        thumbnail?: string;
        images?: string[];
        sellingPrice?: number;
        mrp?: number;
        vendorId?: string;
        status?: string;
        stock?: number;
      }>;

      for (const product of productArray) {
        if (!product.id) continue;
        productMap.set(product.id, {
          id: product.id,
          name: product.name || '',
          image: product.thumbnail || product.images?.[0],
          price: product.sellingPrice || product.mrp || 0,
          vendorId: product.vendorId || '',
          inStock: product.status === 'active' && (product.stock || 0) > 0,
        });
      }

      return productMap;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error('Failed to fetch products:', message);
      return new Map();
    }
  }

  async checkStock(productId: string, variantId?: string): Promise<boolean> {
    try {
      const result = await firstValueFrom<unknown>(
        this.productClient
          .send('check-stock', { productId, variantId })
          .pipe(timeout(3000)),
      );
      const stockResult = result as { inStock?: boolean };
      return stockResult.inStock ?? false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error('Failed to check stock:', message);
      return false;
    }
  }
}
