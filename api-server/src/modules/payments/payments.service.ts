import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentRecord, PaymentStatus } from './entities/payment-record.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(PaymentRecord)
    private paymentsRepository: Repository<PaymentRecord>,
  ) {}

  async create(data: {
    orderId: string;
    orderType: string;
    userId: string;
    amount: number;
    paymentMethod?: string;
  }): Promise<PaymentRecord> {
    const payment = this.paymentsRepository.create({
      ...data,
      status: PaymentStatus.PENDING,
    });

    return this.paymentsRepository.save(payment);
  }

  async findAll(filters?: {
    userId?: string;
    orderId?: string;
    status?: PaymentStatus;
  }): Promise<PaymentRecord[]> {
    const query = this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.user', 'user');

    if (filters?.userId) {
      query.andWhere('payment.userId = :userId', { userId: filters.userId });
    }

    if (filters?.orderId) {
      query.andWhere('payment.orderId = :orderId', {
        orderId: filters.orderId,
      });
    }

    if (filters?.status) {
      query.andWhere('payment.status = :status', { status: filters.status });
    }

    return query.orderBy('payment.createdAt', 'DESC').getMany();
  }

  async findByUser(userId: string): Promise<PaymentRecord[]> {
    return this.paymentsRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByOrder(
    orderId: string,
    orderType: string,
  ): Promise<PaymentRecord[]> {
    return this.paymentsRepository.find({
      where: { orderId, orderType },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PaymentRecord> {
    const payment = await this.paymentsRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async updateStatus(
    id: string,
    status: PaymentStatus,
    transactionId?: string,
  ): Promise<PaymentRecord> {
    const payment = await this.findOne(id);

    payment.status = status;

    if (transactionId) {
      payment.transactionId = transactionId;
    }

    if (status === PaymentStatus.PAID) {
      payment.paidAt = new Date();
    }

    return this.paymentsRepository.save(payment);
  }

  async markAsPaid(id: string, transactionId?: string): Promise<PaymentRecord> {
    return this.updateStatus(id, PaymentStatus.PAID, transactionId);
  }

  async markAsFailed(id: string): Promise<PaymentRecord> {
    return this.updateStatus(id, PaymentStatus.FAILED);
  }

  async refund(id: string): Promise<PaymentRecord> {
    return this.updateStatus(id, PaymentStatus.REFUNDED);
  }

  async getStats(userId?: string): Promise<{
    totalPending: number;
    totalPaid: number;
    totalFailed: number;
    totalRefunded: number;
    totalAmount: number;
  }> {
    const payments = userId
      ? await this.findByUser(userId)
      : await this.findAll();

    return {
      totalPending: payments.filter((p) => p.status === PaymentStatus.PENDING)
        .length,
      totalPaid: payments.filter((p) => p.status === PaymentStatus.PAID).length,
      totalFailed: payments.filter((p) => p.status === PaymentStatus.FAILED)
        .length,
      totalRefunded: payments.filter((p) => p.status === PaymentStatus.REFUNDED)
        .length,
      totalAmount: payments
        .filter((p) => p.status === PaymentStatus.PAID)
        .reduce((sum, p) => sum + Number(p.amount), 0),
    };
  }
}
