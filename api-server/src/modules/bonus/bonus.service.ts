import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BonusLog, BonusStatus } from './entities/bonus-log.entity';
import { UserRole } from '../users/entities';

@Injectable()
export class BonusService {
  constructor(
    @InjectRepository(BonusLog)
    private bonusLogsRepository: Repository<BonusLog>,
  ) {}

  async create(data: {
    userId: string;
    userType: UserRole;
    amount: number;
    orderId?: string;
    reason?: string;
  }): Promise<BonusLog> {
    const lastLog = await this.bonusLogsRepository.findOne({
      where: { userId: data.userId },
      order: { createdAt: 'DESC' },
    });

    const balance = (lastLog?.balance || 0) + data.amount;

    const bonusLog = this.bonusLogsRepository.create({
      ...data,
      balance,
      status: BonusStatus.COMPLETED,
    });

    return this.bonusLogsRepository.save(bonusLog);
  }

  async findAll(filters?: {
    userId?: string;
    userType?: UserRole;
    status?: BonusStatus;
  }): Promise<BonusLog[]> {
    const query = this.bonusLogsRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user');

    if (filters?.userId) {
      query.andWhere('log.userId = :userId', { userId: filters.userId });
    }

    if (filters?.userType) {
      query.andWhere('log.userType = :userType', {
        userType: filters.userType,
      });
    }

    if (filters?.status) {
      query.andWhere('log.status = :status', { status: filters.status });
    }

    return query.orderBy('log.createdAt', 'DESC').getMany();
  }

  async findByUser(userId: string): Promise<BonusLog[]> {
    return this.bonusLogsRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<BonusLog> {
    const log = await this.bonusLogsRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!log) {
      throw new NotFoundException('Bonus log not found');
    }

    return log;
  }

  async getBalance(userId: string): Promise<{ balance: number }> {
    const lastLog = await this.bonusLogsRepository.findOne({
      where: { userId, status: BonusStatus.COMPLETED },
      order: { createdAt: 'DESC' },
    });

    return {
      balance: lastLog?.balance || 0,
    };
  }

  async getStats(userId: string): Promise<{
    balance: number;
    totalEarned: number;
    totalUsed: number;
    transactionCount: number;
  }> {
    const logs = await this.findByUser(userId);

    const totalEarned = logs
      .filter((l) => l.amount > 0 && l.status === BonusStatus.COMPLETED)
      .reduce((sum, l) => sum + Number(l.amount), 0);

    const totalUsed = logs
      .filter((l) => l.amount < 0 && l.status === BonusStatus.COMPLETED)
      .reduce((sum, l) => sum + Math.abs(Number(l.amount)), 0);

    const lastLog = logs[0];

    return {
      balance: lastLog?.balance || 0,
      totalEarned,
      totalUsed,
      transactionCount: logs.length,
    };
  }

  async getAllStats(userType?: UserRole): Promise<{
    totalUsers: number;
    totalBalance: number;
    totalEarned: number;
  }> {
    const query = this.bonusLogsRepository
      .createQueryBuilder('log')
      .select('log.userId', 'userId')
      .addSelect('MAX(log.balance)', 'balance')
      .addSelect(
        'SUM(CASE WHEN log.amount > 0 THEN log.amount ELSE 0 END)',
        'totalEarned',
      )
      .groupBy('log.userId');

    if (userType) {
      query.where('log.userType = :userType', { userType });
    }

    const results = await query.getRawMany();

    return {
      totalUsers: results.length,
      totalBalance: results.reduce(
        (sum, r) => sum + (parseFloat(r.balance) || 0),
        0,
      ),
      totalEarned: results.reduce(
        (sum, r) => sum + (parseFloat(r.totalEarned) || 0),
        0,
      ),
    };
  }
}
