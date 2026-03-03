import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { B2bOrder, B2bOrderStatus } from '../entities/b2b-order.entity';
import { B2bProduct, ProductStatus } from '../entities/b2b-product.entity';
import { B2bPriceTier } from '../entities/b2b-price-tier.entity';

@Injectable()
export class B2bOrdersService {
  constructor(
    @InjectRepository(B2bOrder)
    private ordersRepository: Repository<B2bOrder>,
    @InjectRepository(B2bProduct)
    private productsRepository: Repository<B2bProduct>,
    @InjectRepository(B2bPriceTier)
    private priceTiersRepository: Repository<B2bPriceTier>,
  ) {}

  async create(
    leaderId: string,
    data: {
      productId: string;
      quantity: number;
    },
  ): Promise<B2bOrder> {
    const product = await this.productsRepository.findOne({
      where: { id: data.productId },
      relations: ['supplier'],
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException('Product is not available');
    }

    const tierPrice = await this.getTierPrice(product.id, data.quantity);
    const finalPrice = tierPrice * data.quantity;

    if (
      product.capacity > 0 &&
      product.totalOrdered + data.quantity > product.capacity
    ) {
      throw new BadRequestException('Quantity exceeds product capacity');
    }

    const order = this.ordersRepository.create({
      productId: product.id,
      leaderId,
      supplierId: product.supplierId,
      quantity: data.quantity,
      tierPriceAtOrder: tierPrice,
      finalPrice,
      status: B2bOrderStatus.PENDING,
    });

    await this.productsRepository.increment(
      { id: product.id },
      'totalOrdered',
      data.quantity,
    );

    return this.ordersRepository.save(order);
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
    return product?.basePrice || 0;
  }

  async findAll(filters?: {
    supplierId?: string;
    leaderId?: string;
    status?: B2bOrderStatus;
  }): Promise<B2bOrder[]> {
    const query = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.product', 'product')
      .leftJoinAndSelect('order.leader', 'leader')
      .leftJoinAndSelect('order.supplier', 'supplier');

    if (filters?.supplierId) {
      query.andWhere('order.supplierId = :supplierId', {
        supplierId: filters.supplierId,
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

  async findBySupplier(supplierId: string): Promise<B2bOrder[]> {
    return this.ordersRepository.find({
      where: { supplierId },
      relations: ['product', 'leader'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByLeader(leaderId: string): Promise<B2bOrder[]> {
    return this.ordersRepository.find({
      where: { leaderId },
      relations: ['product', 'supplier'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<B2bOrder> {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: ['product', 'leader', 'supplier'],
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
    status: B2bOrderStatus,
  ): Promise<B2bOrder> {
    const order = await this.findOne(id);

    if (userRole === 'supplier' && order.supplierId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    if (userRole === 'leader' && order.leaderId !== userId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    if (status === B2bOrderStatus.CONFIRMED && userRole !== 'supplier') {
      throw new ForbiddenException('Only supplier can confirm orders');
    }

    if (status === B2bOrderStatus.COMPLETED) {
      if (order.status !== B2bOrderStatus.CONFIRMED) {
        throw new BadRequestException(
          'Order must be confirmed before completing',
        );
      }
      order.settledAt = new Date();
    }

    if (status === B2bOrderStatus.CANCELLED) {
      if (order.status === B2bOrderStatus.COMPLETED) {
        throw new BadRequestException('Cannot cancel completed orders');
      }
      await this.productsRepository.decrement(
        { id: order.productId },
        'totalOrdered',
        order.quantity,
      );
    }

    order.status = status;
    return this.ordersRepository.save(order);
  }

  async confirm(id: string, supplierId: string): Promise<B2bOrder> {
    const order = await this.findOne(id);

    if (order.supplierId !== supplierId) {
      throw new ForbiddenException('You can only confirm your own orders');
    }

    if (order.status !== B2bOrderStatus.PENDING) {
      throw new BadRequestException('Order is not pending');
    }

    order.status = B2bOrderStatus.CONFIRMED;
    return this.ordersRepository.save(order);
  }

  async complete(id: string, supplierId: string): Promise<B2bOrder> {
    const order = await this.findOne(id);

    if (order.supplierId !== supplierId) {
      throw new ForbiddenException('You can only complete your own orders');
    }

    if (order.status !== B2bOrderStatus.CONFIRMED) {
      throw new BadRequestException('Order must be confirmed first');
    }

    order.status = B2bOrderStatus.COMPLETED;
    order.settledAt = new Date();
    return this.ordersRepository.save(order);
  }

  async cancel(
    id: string,
    userId: string,
    userRole: string,
  ): Promise<B2bOrder> {
    const order = await this.findOne(id);

    if (userRole === 'supplier' && order.supplierId !== userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (userRole === 'leader' && order.leaderId !== userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (order.status === B2bOrderStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel completed orders');
    }

    await this.productsRepository.decrement(
      { id: order.productId },
      'totalOrdered',
      order.quantity,
    );

    order.status = B2bOrderStatus.CANCELLED;
    return this.ordersRepository.save(order);
  }

  async getSupplierStats(supplierId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    totalAmount: number;
  }> {
    const orders = await this.findBySupplier(supplierId);

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === B2bOrderStatus.PENDING).length,
      confirmed: orders.filter((o) => o.status === B2bOrderStatus.CONFIRMED)
        .length,
      completed: orders.filter((o) => o.status === B2bOrderStatus.COMPLETED)
        .length,
      cancelled: orders.filter((o) => o.status === B2bOrderStatus.CANCELLED)
        .length,
      totalAmount: orders
        .filter((o) => o.status === B2bOrderStatus.COMPLETED)
        .reduce((sum, o) => sum + (o.finalPrice || 0), 0),
    };
  }

  async getLeaderStats(leaderId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    totalAmount: number;
  }> {
    const orders = await this.findByLeader(leaderId);

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === B2bOrderStatus.PENDING).length,
      confirmed: orders.filter((o) => o.status === B2bOrderStatus.CONFIRMED)
        .length,
      completed: orders.filter((o) => o.status === B2bOrderStatus.COMPLETED)
        .length,
      cancelled: orders.filter((o) => o.status === B2bOrderStatus.CANCELLED)
        .length,
      totalAmount: orders
        .filter((o) => o.status === B2bOrderStatus.COMPLETED)
        .reduce((sum, o) => sum + (o.finalPrice || 0), 0),
    };
  }
}
