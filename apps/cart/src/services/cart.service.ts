import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CartRepository } from '../repositories/cart.repository';
import { ProductRpcService } from '../integration/product-rpc.service';
import { AddToCartDto } from '../dto/add-to-cart.dto';
import { UpdateCartItemDto } from '../dto/update-cart-item.dto';
import {
  CartResponseDto,
  VendorGroupDto,
  CartItemResponseDto,
} from '../dto/cart-response.dto';

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepo: CartRepository,
    private readonly productRpc: ProductRpcService,
  ) {}

  async addToCart(
    userId: string | undefined,
    dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    // Find or create cart
    let cart = userId
      ? await this.cartRepo.findCartByUser(userId)
      : dto.sessionId
        ? await this.cartRepo.findCartBySession(dto.sessionId)
        : null;

    if (!cart) {
      cart = await this.cartRepo.createCart({
        userId,
        sessionId: dto.sessionId,
      });
    }

    // Check if item already exists in cart
    const existingItem = await this.cartRepo.findItemInCart(
      cart.id,
      dto.productId,
      dto.variantId,
    );

    if (existingItem) {
      // Update quantity
      await this.cartRepo.updateItem(
        existingItem.id,
        existingItem.quantity + dto.quantity,
      );
    } else {
      // Fetch product info
      const productMap = await this.productRpc.getProductsByIds([
        dto.productId,
      ]);
      const product = productMap.get(dto.productId);

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      if (!product.inStock) {
        throw new BadRequestException('Product is out of stock');
      }

      // Add new item
      await this.cartRepo.addItem(cart.id, {
        productId: dto.productId,
        variantId: dto.variantId,
        vendorId: product.vendorId,
        quantity: dto.quantity,
        priceSnapshot: product.price,
      });
    }

    return this.getCart(userId, dto.sessionId);
  }

  async updateCartItem(
    userId: string | undefined,
    itemId: string,
    dto: UpdateCartItemDto,
    sessionId?: string,
  ): Promise<CartResponseDto> {
    const item = await this.cartRepo.findItemById(itemId);

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    // Verify ownership
    const cart = await this.cartRepo.findCartById(item.cartId);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    if (
      (userId && cart.userId !== userId) ||
      (sessionId && cart.sessionId !== sessionId)
    ) {
      throw new BadRequestException('Cart item does not belong to you');
    }

    await this.cartRepo.updateItem(itemId, dto.quantity);

    return this.getCart(userId, sessionId);
  }

  async removeCartItem(
    userId: string | undefined,
    itemId: string,
    sessionId?: string,
  ): Promise<CartResponseDto> {
    const item = await this.cartRepo.findItemById(itemId);

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    // Verify ownership
    const cart = await this.cartRepo.findCartById(item.cartId);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    if (
      (userId && cart.userId !== userId) ||
      (sessionId && cart.sessionId !== sessionId)
    ) {
      throw new BadRequestException('Cart item does not belong to you');
    }

    await this.cartRepo.removeItem(itemId);

    return this.getCart(userId, sessionId);
  }

  async getCart(
    userId: string | undefined,
    sessionId?: string,
  ): Promise<CartResponseDto> {
    const cart = userId
      ? await this.cartRepo.findCartByUser(userId)
      : sessionId
        ? await this.cartRepo.findCartBySession(sessionId)
        : null;

    if (!cart || !cart.items || cart.items.length === 0) {
      return {
        id: cart?.id || '',
        userId: userId,
        vendors: [],
        totalItems: 0,
        totalAmount: 0,
        createdAt: cart?.createdAt || new Date(),
        updatedAt: cart?.updatedAt || new Date(),
      };
    }

    // Fetch current product prices
    const productIds = cart.items.map((item) => item.productId);
    const productMap = await this.productRpc.getProductsByIds(productIds);

    // Group items by vendor
    const vendorGroups = new Map<string, CartItemResponseDto[]>();

    for (const item of cart.items) {
      const product = productMap.get(item.productId);
      const currentPrice = product?.price || item.priceSnapshot;

      const cartItem: CartItemResponseDto = {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        vendorId: item.vendorId,
        quantity: item.quantity,
        price: currentPrice,
        priceSnapshot: Number(item.priceSnapshot),
        subtotal: currentPrice * item.quantity,
        productName: product?.name || 'Unknown Product',
        productImage: product?.image,
        inStock: product?.inStock || false,
        createdAt: item.createdAt,
      };

      if (!vendorGroups.has(item.vendorId)) {
        vendorGroups.set(item.vendorId, []);
      }
      vendorGroups.get(item.vendorId)!.push(cartItem);
    }

    // Build vendor groups with subtotals
    const vendors: VendorGroupDto[] = [];
    let totalAmount = 0;
    let totalItems = 0;

    for (const [vendorId, items] of vendorGroups) {
      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
      vendors.push({
        vendorId,
        vendorName: `Vendor ${vendorId.substring(0, 8)}`, // TODO: Fetch vendor name via RPC
        items,
        subtotal,
      });
      totalAmount += subtotal;
      totalItems += items.length;
    }

    return {
      id: cart.id,
      userId: cart.userId,
      vendors,
      totalItems,
      totalAmount,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    };
  }

  async clearCart(
    userId: string | undefined,
    sessionId?: string,
  ): Promise<void> {
    const cart = userId
      ? await this.cartRepo.findCartByUser(userId)
      : sessionId
        ? await this.cartRepo.findCartBySession(sessionId)
        : null;

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    await this.cartRepo.clearCart(cart.id);
  }

  async migrateGuestCart(sessionId: string, userId: string): Promise<void> {
    await this.cartRepo.migrateGuestCart(sessionId, userId);
  }
}
