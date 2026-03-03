import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceLock } from '../entities/price-lock.entity';
import { B2cOrder } from '../entities/b2c-order.entity';
import { B2cProduct } from '../entities/b2c-product.entity';
import { B2cPriceTier } from '../entities/b2c-price-tier.entity';

@Injectable()
export class PriceLockService {
  constructor(
    @InjectRepository(PriceLock)
    private priceLockRepository: Repository<PriceLock>,
    @InjectRepository(B2cOrder)
    private orderRepository: Repository<B2cOrder>,
    @InjectRepository(B2cProduct)
    private productRepository: Repository<B2cProduct>,
    @InjectRepository(B2cPriceTier)
    private priceTierRepository: Repository<B2cPriceTier>,
  ) {}

  /**
   * 創建價格鎖定
   */
  async createPriceLock(
    orderId: string,
    productId: string,
    quantity: number,
    lockDurationMinutes: number = 30,
  ): Promise<PriceLock> {
    // 檢查訂單是否存在
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // 檢查商品是否存在
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // 檢查是否已有有效的價格鎖定
    const existingLock = await this.priceLockRepository.findOne({
      where: {
        orderId,
        isActive: true,
      },
    });

    if (existingLock) {
      throw new ConflictException('Price lock already exists for this order');
    }

    // 獲取當前價格層級
    const priceTier = await this.getCurrentPriceTier(productId, quantity);
    if (!priceTier) {
      throw new BadRequestException('No valid price tier found for quantity');
    }

    // 計算鎖定價格
    const lockedPrice = priceTier.tierPrice;

    // 創建價格鎖定
    const priceLock = this.priceLockRepository.create({
      orderId,
      productId,
      priceTierId: priceTier.id,
      lockedPrice,
      lockedAt: new Date(),
      expiresAt: new Date(Date.now() + lockDurationMinutes * 60 * 1000),
      isActive: true,
    });

    return await this.priceLockRepository.save(priceLock);
  }

  /**
   * 獲取當前價格層級
   */
  private async getCurrentPriceTier(
    productId: string,
    quantity: number,
  ): Promise<B2cPriceTier | null> {
    const priceTiers = await this.priceTierRepository.find({
      where: { productId },
      order: { minQuantity: 'ASC' },
    });

    // 找到適合數量的價格層級
    let selectedTier: B2cPriceTier | null = null;
    for (const tier of priceTiers) {
      if (quantity >= tier.minQuantity) {
        selectedTier = tier;
      } else {
        break;
      }
    }

    return selectedTier;
  }

  /**
   * 驗證價格鎖定是否有效
   */
  async validatePriceLock(priceLockId: string): Promise<boolean> {
    const priceLock = await this.priceLockRepository.findOne({
      where: { id: priceLockId },
    });

    if (!priceLock) {
      return false;
    }

    // 檢查是否過期
    if (priceLock.expiresAt < new Date()) {
      await this.deactivatePriceLock(priceLockId);
      return false;
    }

    // 檢查是否仍為活躍狀態
    return priceLock.isActive;
  }

  /**
   * 停用價格鎖定
   */
  async deactivatePriceLock(priceLockId: string): Promise<void> {
    await this.priceLockRepository.update(
      { id: priceLockId },
      {
        isActive: false,
        updatedAt: new Date(),
      },
    );
  }

  /**
   * 獲取訂單的價格鎖定
   */
  async getOrderPriceLock(orderId: string): Promise<PriceLock | null> {
    return await this.priceLockRepository.findOne({
      where: {
        orderId,
        isActive: true,
      },
      relations: ['product', 'priceTier'],
    });
  }

  /**
   * 通過鎖定ID獲取價格鎖定
   */
  async getOrderPriceLockByLockId(
    priceLockId: string,
  ): Promise<PriceLock | null> {
    return await this.priceLockRepository.findOne({
      where: { id: priceLockId },
      relations: ['order'],
    });
  }

  /**
   * 清理過期的價格鎖定
   */
  async cleanupExpiredPriceLocks(): Promise<number> {
    const result = await this.priceLockRepository
      .createQueryBuilder()
      .update()
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where('expires_at < :now', { now: new Date() })
      .andWhere('is_active = :active', { active: true })
      .execute();

    return result.affected || 0;
  }

  /**
   * 延長價格鎖定時間
   */
  async extendPriceLock(
    priceLockId: string,
    additionalMinutes: number,
  ): Promise<PriceLock> {
    const priceLock = await this.priceLockRepository.findOne({
      where: { id: priceLockId },
    });

    if (!priceLock) {
      throw new NotFoundException('Price lock not found');
    }

    if (!priceLock.isActive) {
      throw new BadRequestException('Price lock is not active');
    }

    // 計算新的過期時間
    const newExpiresAt = new Date(
      Math.max(
        priceLock.expiresAt.getTime(),
        Date.now() + additionalMinutes * 60 * 1000,
      ),
    );

    priceLock.expiresAt = newExpiresAt;
    priceLock.updatedAt = new Date();

    return await this.priceLockRepository.save(priceLock);
  }
}
