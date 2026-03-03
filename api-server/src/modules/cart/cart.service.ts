import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItem } from './entities/cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem)
    private cartRepository: Repository<CartItem>,
  ) {}

  async getCart(userId: string): Promise<CartItem[]> {
    return this.cartRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async addItem(
    userId: string,
    productId: string,
    productType: 'b2b' | 'b2c',
    quantity: number,
    unitPrice?: number,
  ): Promise<CartItem> {
    const existingItem = await this.cartRepository.findOne({
      where: { userId, productId, productType },
    });

    if (existingItem) {
      existingItem.quantity += quantity;
      if (unitPrice) {
        existingItem.unitPrice = unitPrice;
      }
      return this.cartRepository.save(existingItem);
    }

    const cartItem = this.cartRepository.create({
      userId,
      productId,
      productType,
      quantity,
      unitPrice,
    });

    return this.cartRepository.save(cartItem);
  }

  async updateQuantity(
    userId: string,
    itemId: string,
    quantity: number,
  ): Promise<CartItem | void> {
    const item = await this.cartRepository.findOne({
      where: { id: itemId, userId },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    if (quantity <= 0) {
      await this.removeItem(userId, itemId);
      return;
    }

    item.quantity = quantity;
    return this.cartRepository.save(item);
  }

  async removeItem(userId: string, itemId: string): Promise<void> {
    const result = await this.cartRepository.delete({ id: itemId, userId });
    if (result.affected === 0) {
      throw new NotFoundException('Cart item not found');
    }
  }

  async clearCart(userId: string): Promise<void> {
    await this.cartRepository.delete({ userId });
  }

  async getCartTotal(
    userId: string,
  ): Promise<{ total: number; itemCount: number }> {
    const items = await this.getCart(userId);
    const total = items.reduce((sum, item) => {
      return sum + (item.unitPrice || 0) * item.quantity;
    }, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    return { total, itemCount };
  }
}
