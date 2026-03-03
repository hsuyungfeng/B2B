import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  B2cOrder,
  B2cOrderStatus,
  PaymentStatus,
} from '../entities/b2c-order.entity';
import { B2cProduct, ProductStatus } from '../entities/b2c-product.entity';
import { CancellationRequestType } from '../entities/cancellation-request.entity';
import { B2cPriceTier } from '../entities/b2c-price-tier.entity';
import { PriceLockService } from '../services/price-lock.service';
import { CancellationService } from '../services/cancellation.service';

@Injectable()
export class B2cOrdersService {
  constructor(
    @InjectRepository(B2cOrder)
    private ordersRepository: Repository<B2cOrder>,
    @InjectRepository(B2cProduct)
    private productsRepository: Repository<B2cProduct>,
    @InjectRepository(B2cPriceTier)
    private priceTiersRepository: Repository<B2cPriceTier>,
    private priceLockService: PriceLockService,
    private cancellationService: CancellationService,
  ) {}

  /**
   * 創建即時訂單（無購物車直接下單）
   */
  async createInstantOrder(
    consumerId: string,
    data: {
      productId: string;
      quantity: number;
      pickupPointId?: string;
      autoCreatePriceLock?: boolean;
    },
  ): Promise<B2cOrder> {
    const product = await this.productsRepository.findOne({
      where: { id: data.productId },
      relations: ['leader'],
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException('Product is not available');
    }

    // 檢查庫存容量
    if (
      product.capacity > 0 &&
      product.totalOrdered + data.quantity > product.capacity
    ) {
      throw new BadRequestException('Quantity exceeds product capacity');
    }

    // 檢查商品是否在有效期限內
    if (product.timeEnd && new Date(product.timeEnd) < new Date()) {
      throw new BadRequestException('Product deadline has passed');
    }

    const tierPrice = await this.getTierPrice(product.id, data.quantity);
    const totalAmount = tierPrice * data.quantity;

    // 創建訂單
    const order = this.ordersRepository.create({
      productId: product.id,
      consumerId,
      leaderId: product.leaderId,
      pickupPointId: data.pickupPointId,
      quantity: data.quantity,
      tierPrice,
      totalAmount,
      status: B2cOrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      // 自動設置可撤銷截止時間（1小時後）
      canCancelUntil: new Date(Date.now() + 60 * 60 * 1000),
    });

    const savedOrder = await this.ordersRepository.save(order);

    // 自動創建價格鎖定（如果啟用）
    if (data.autoCreatePriceLock !== false) {
      try {
        const priceLock = await this.priceLockService.createPriceLock(
          savedOrder.id,
          product.id,
          data.quantity,
          30, // 30分鐘鎖定期
        );

        // 更新訂單的價格鎖定ID
        savedOrder.priceLockId = priceLock.id;
        await this.ordersRepository.save(savedOrder);
      } catch (error) {
        // 價格鎖定失敗不影響訂單創建，但記錄錯誤
        console.error('Failed to create price lock:', error);
      }
    }

    // 更新商品訂購數量
    await this.productsRepository.increment(
      { id: product.id },
      'totalOrdered',
      data.quantity,
    );

    return savedOrder;
  }

  /**
   * 傳統創建訂單方法（保持向後兼容）
   */
  async create(
    consumerId: string,
    data: {
      productId: string;
      quantity: number;
      pickupPointId?: string;
    },
  ): Promise<B2cOrder> {
    return this.createInstantOrder(consumerId, {
      ...data,
      autoCreatePriceLock: false,
    });
  }

  private async getTierPrice(
    productId: string,
    quantity: number,
  ): Promise<number> {
    const tiers = await this.priceTiersRepository.find({
      where: { productId },
      order: { minQuantity: 'DESC' },
    });

    for (const tier of tiers) {
      if (quantity >= tier.minQuantity) {
        return tier.tierPrice;
      }
    }

    const product = await this.productsRepository.findOne({
      where: { id: productId },
    });
    return product?.retailPrice || 0;
  }

  async findAll(filters?: {
    consumerId?: string;
    leaderId?: string;
    status?: B2cOrderStatus;
  }): Promise<B2cOrder[]> {
    const query = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.product', 'product')
      .leftJoinAndSelect('order.consumer', 'consumer')
      .leftJoinAndSelect('order.leader', 'leader')
      .leftJoinAndSelect('order.pickupPoint', 'pickupPoint');

    if (filters?.consumerId) {
      query.andWhere('order.consumerId = :consumerId', {
        consumerId: filters.consumerId,
      });
    }

    if (filters?.leaderId) {
      query.andWhere('order.leaderId = :leaderId', {
        leaderId: filters.leaderId,
      });
    }

    if (filters?.status) {
      query.andWhere('order.status = :status', { status: filters.status });
    }

    return query.orderBy('order.createdAt', 'DESC').getMany();
  }

  async findByConsumer(consumerId: string): Promise<B2cOrder[]> {
    return this.ordersRepository.find({
      where: { consumerId },
      relations: ['product', 'leader', 'pickupPoint'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByLeader(leaderId: string): Promise<B2cOrder[]> {
    return this.ordersRepository.find({
      where: { leaderId },
      relations: ['product', 'consumer', 'pickupPoint'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<B2cOrder> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['product', 'consumer', 'leader', 'pickupPoint'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async updateStatus(
    id: string,
    userId: string,
    userRole: string,
    status: B2cOrderStatus,
  ): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (userRole === 'consumer' && order.consumerId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    if (userRole === 'leader' && order.leaderId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    order.status = status;
    return this.ordersRepository.save(order);
  }

  async confirm(id: string, leaderId: string): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (order.leaderId !== leaderId) {
      throw new ForbiddenException('You can only confirm your own orders');
    }

    if (order.status !== B2cOrderStatus.PENDING) {
      throw new BadRequestException('Order is not pending');
    }

    order.status = B2cOrderStatus.CONFIRMED;
    return this.ordersRepository.save(order);
  }

  async ship(id: string, leaderId: string): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (order.leaderId !== leaderId) {
      throw new ForbiddenException('You can only ship your own orders');
    }

    if (order.status !== B2cOrderStatus.CONFIRMED) {
      throw new BadRequestException('Order must be confirmed first');
    }

    order.status = B2cOrderStatus.SHIPPED;
    return this.ordersRepository.save(order);
  }

  async complete(id: string, leaderId: string): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (order.leaderId !== leaderId) {
      throw new ForbiddenException('You can only complete your own orders');
    }

    if (order.status !== B2cOrderStatus.SHIPPED) {
      throw new BadRequestException('Order must be shipped first');
    }

    order.status = B2cOrderStatus.COMPLETED;
    return this.ordersRepository.save(order);
  }

  async cancel(
    id: string,
    userId: string,
    userRole: string,
  ): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (userRole === 'consumer' && order.consumerId !== userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (userRole === 'leader' && order.leaderId !== userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (order.status === B2cOrderStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel completed orders');
    }

    await this.productsRepository.decrement(
      { id: order.productId },
      'totalOrdered',
      order.quantity,
    );

    order.status = B2cOrderStatus.CANCELLED;
    return this.ordersRepository.save(order);
  }

  async updatePaymentStatus(
    id: string,
    userId: string,
    userRole: string,
    paymentStatus: PaymentStatus,
  ): Promise<B2cOrder> {
    const order = await this.findOne(id);

    if (userRole === 'consumer' && order.consumerId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    if (userRole === 'leader' && order.leaderId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    order.paymentStatus = paymentStatus;
    return this.ordersRepository.save(order);
  }

  async getLeaderStats(leaderId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    shipped: number;
    completed: number;
    cancelled: number;
    totalAmount: number;
  }> {
    const orders = await this.findByLeader(leaderId);

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === B2cOrderStatus.PENDING).length,
      confirmed: orders.filter((o) => o.status === B2cOrderStatus.CONFIRMED)
        .length,
      shipped: orders.filter((o) => o.status === B2cOrderStatus.SHIPPED).length,
      completed: orders.filter((o) => o.status === B2cOrderStatus.COMPLETED)
        .length,
      cancelled: orders.filter((o) => o.status === B2cOrderStatus.CANCELLED)
        .length,
      totalAmount: orders
        .filter((o) => o.status === B2cOrderStatus.COMPLETED)
        .reduce((sum, o) => sum + Number(o.totalAmount), 0),
    };
  }

  async getConsumerStats(consumerId: string): Promise<{
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
    totalSpent: number;
  }> {
    const orders = await this.findByConsumer(consumerId);

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === B2cOrderStatus.PENDING).length,
      completed: orders.filter((o) => o.status === B2cOrderStatus.COMPLETED)
        .length,
      cancelled: orders.filter((o) => o.status === B2cOrderStatus.CANCELLED)
        .length,
      totalSpent: orders
        .filter((o) => o.status === B2cOrderStatus.COMPLETED)
        .reduce((sum, o) => sum + Number(o.totalAmount), 0),
    };
  }

  /**
   * 檢查訂單是否可撤銷（1小時內）
   */
  async canCancelOrder(orderId: string, userId: string): Promise<boolean> {
    const order = await this.findOne(orderId);

    // 檢查訂單是否屬於該用戶
    if (order.consumerId !== userId) {
      return false;
    }

    // 檢查訂單狀態
    if (order.status !== B2cOrderStatus.PENDING) {
      return false;
    }

    // 檢查是否在可撤銷時間內
    if (!order.canCancelUntil || order.canCancelUntil < new Date()) {
      return false;
    }

    return true;
  }

  /**
   * 自動撤銷訂單（1小時內）
   */
  async autoCancelOrder(orderId: string, userId: string): Promise<B2cOrder> {
    const canCancel = await this.canCancelOrder(orderId, userId);
    if (!canCancel) {
      throw new BadRequestException('Order cannot be cancelled');
    }

    const order = await this.findOne(orderId);

    // 創建自動撤銷記錄
    const cancellationRequest =
      await this.cancellationService.createCancellationRequest({
        orderId,
        userId,
        requestType: CancellationRequestType.AUTO,
        reason: '自動撤銷（1小時內）',
      });

    // 更新訂單狀態
    order.status = B2cOrderStatus.CANCELLED;
    order.cancellationRequestId = cancellationRequest.id;

    // 停用價格鎖定（如果存在）
    if (order.priceLockId) {
      await this.priceLockService.deactivatePriceLock(order.priceLockId);
    }

    // 更新商品訂購數量
    await this.productsRepository.decrement(
      { id: order.productId },
      'totalOrdered',
      order.quantity,
    );

    return this.ordersRepository.save(order);
  }

  /**
   * 獲取訂單的即時狀態信息
   */
  async getOrderRealTimeStatus(orderId: string): Promise<{
    order: B2cOrder;
    canCancel: boolean;
    canCancelUntil: Date | null;
    priceLock: {
      hasLock: boolean;
      isActive: boolean;
      lockedPrice: number | null;
      expiresAt: Date | null;
    };
    cancellationRequest: {
      hasRequest: boolean;
      status: string | null;
      type: string | null;
    };
  }> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: [
        'product',
        'consumer',
        'leader',
        'priceLock',
        'cancellationRequest',
      ],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const canCancel = order.canCancelUntil
      ? order.canCancelUntil > new Date() &&
        order.status === B2cOrderStatus.PENDING
      : false;

    const priceLockInfo = order.priceLock
      ? {
          hasLock: true,
          isActive: order.priceLock.isActive,
          lockedPrice: order.priceLock.lockedPrice,
          expiresAt: order.priceLock.expiresAt,
        }
      : {
          hasLock: false,
          isActive: false,
          lockedPrice: null,
          expiresAt: null,
        };

    const cancellationInfo = order.cancellationRequest
      ? {
          hasRequest: true,
          status: order.cancellationRequest.status,
          type: order.cancellationRequest.requestType,
        }
      : {
          hasRequest: false,
          status: null,
          type: null,
        };

    return {
      order,
      canCancel,
      canCancelUntil: order.canCancelUntil,
      priceLock: priceLockInfo,
      cancellationRequest: cancellationInfo,
    };
  }
}
