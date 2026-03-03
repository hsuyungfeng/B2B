import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformFee, FeeStatus } from './entities/platform-fee.entity';
import { UserRole } from '../users/entities';

@Injectable()
export class FeesService {
  constructor(
    @InjectRepository(PlatformFee)
    private feesRepository: Repository<PlatformFee>,
  ) {}

  async create(data: {
    userId: string;
    userType: UserRole;
    period: string;
    orderTotal: number;
    feeRate: number;
    dueDate?: Date;
  }): Promise<PlatformFee> {
    const feeAmount = data.orderTotal * data.feeRate;

    const fee = this.feesRepository.create({
      ...data,
      feeAmount,
      status: FeeStatus.UNPAID,
    });

    return this.feesRepository.save(fee);
  }

  async findAll(filters?: {
    userId?: string;
    userType?: UserRole;
    status?: FeeStatus;
    period?: string;
  }): Promise<PlatformFee[]> {
    const query = this.feesRepository
      .createQueryBuilder('fee')
      .leftJoinAndSelect('fee.user', 'user');

    if (filters?.userId) {
      query.andWhere('fee.userId = :userId', { userId: filters.userId });
    }

    if (filters?.userType) {
      query.andWhere('fee.userType = :userType', {
        userType: filters.userType,
      });
    }

    if (filters?.status) {
      query.andWhere('fee.status = :status', { status: filters.status });
    }

    if (filters?.period) {
      query.andWhere('fee.period = :period', { period: filters.period });
    }

    return query.orderBy('fee.createdAt', 'DESC').getMany();
  }

  async findByUser(userId: string): Promise<PlatformFee[]> {
    return this.feesRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PlatformFee> {
    const fee = await this.feesRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!fee) {
      throw new NotFoundException('Fee not found');
    }

    return fee;
  }

  async updateStatus(id: string, status: FeeStatus): Promise<PlatformFee> {
    const fee = await this.findOne(id);
    fee.status = status;
    return this.feesRepository.save(fee);
  }

  async markAsPaid(id: string): Promise<PlatformFee> {
    return this.updateStatus(id, FeeStatus.PAID);
  }

  async getUnpaidFees(userId: string): Promise<PlatformFee[]> {
    return this.feesRepository.find({
      where: { userId, status: FeeStatus.UNPAID },
      order: { dueDate: 'ASC' },
    });
  }

  async getStats(userId?: string): Promise<{
    totalUnpaid: number;
    totalPaid: number;
    totalOverdue: number;
    totalAmount: number;
  }> {
    const fees = userId ? await this.findByUser(userId) : await this.findAll();

    return {
      totalUnpaid: fees.filter((f) => f.status === FeeStatus.UNPAID).length,
      totalPaid: fees.filter((f) => f.status === FeeStatus.PAID).length,
      totalOverdue: fees.filter((f) => f.status === FeeStatus.OVERDUE).length,
      totalAmount: fees
        .filter((f) => f.status === FeeStatus.PAID)
        .reduce((sum, f) => sum + Number(f.feeAmount), 0),
    };
  }

  async getAllStats(userType?: UserRole): Promise<{
    totalUsers: number;
    totalUnpaid: number;
    totalPaid: number;
    totalAmount: number;
  }> {
    const filters = userType ? { userType } : undefined;
    const fees = await this.findAll(filters);

    const uniqueUsers = new Set(fees.map((f) => f.userId));

    return {
      totalUsers: uniqueUsers.size,
      totalUnpaid: fees.filter((f) => f.status === FeeStatus.UNPAID).length,
      totalPaid: fees.filter((f) => f.status === FeeStatus.PAID).length,
      totalAmount: fees
        .filter((f) => f.status === FeeStatus.PAID)
        .reduce((sum, f) => sum + Number(f.feeAmount), 0),
    };
  }
}
