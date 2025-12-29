import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../entities/cart.entity';
import { CartItem } from '../entities/cart-item.entity';

@Injectable()
export class CartRepository {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepo: Repository<CartItem>,
  ) {}

  async findCartByUser(userId: string): Promise<Cart | null> {
    return this.cartRepo.findOne({
      where: { userId },
      relations: ['items'],
    });
  }

  async findCartBySession(sessionId: string): Promise<Cart | null> {
    return this.cartRepo.findOne({
      where: { sessionId },
      relations: ['items'],
    });
  }

  async findCartById(cartId: string): Promise<Cart | null> {
    return this.cartRepo.findOne({
      where: { id: cartId },
      relations: ['items'],
    });
  }

  async createCart(data: {
    userId?: string;
    sessionId?: string;
  }): Promise<Cart> {
    const cart = this.cartRepo.create(data);
    return this.cartRepo.save(cart);
  }

  async addItem(
    cartId: string,
    itemData: Partial<CartItem>,
  ): Promise<CartItem> {
    const item = this.cartItemRepo.create({
      cartId,
      ...itemData,
    });
    return this.cartItemRepo.save(item);
  }

  async updateItem(itemId: string, quantity: number): Promise<CartItem | null> {
    await this.cartItemRepo.update(itemId, { quantity });
    return this.cartItemRepo.findOne({ where: { id: itemId } });
  }

  async removeItem(itemId: string): Promise<void> {
    await this.cartItemRepo.delete(itemId);
  }

  async findItemById(itemId: string): Promise<CartItem | null> {
    return this.cartItemRepo.findOne({ where: { id: itemId } });
  }

  async findItemInCart(
    cartId: string,
    productId: string,
    variantId?: string,
  ): Promise<CartItem | null> {
    const query: { cartId: string; productId: string; variantId?: string } = {
      cartId,
      productId,
    };
    if (variantId) {
      query.variantId = variantId;
    }
    return this.cartItemRepo.findOne({ where: query });
  }

  async clearCart(cartId: string): Promise<void> {
    await this.cartItemRepo.delete({ cartId });
  }

  async migrateGuestCart(sessionId: string, userId: string): Promise<void> {
    const guestCart = await this.cartRepo.findOne({ where: { sessionId } });
    if (guestCart) {
      guestCart.userId = userId;
      guestCart.sessionId = undefined;
      await this.cartRepo.save(guestCart);
    }
  }

  async deleteCart(cartId: string): Promise<void> {
    await this.cartRepo.delete(cartId);
  }
}
