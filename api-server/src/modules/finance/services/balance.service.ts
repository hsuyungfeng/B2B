import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import {
  PrepaidTransaction,
  TransactionType,
} from '../entities/prepaid-transaction.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { BalanceStatus } from '../entities/balance-status.enum';
import { NotificationsService } from '../../notifications/notifications.service';
// Notification type constants
const NotificationType = {
  BALANCE_TOPUP: 'BALANCE_TOPUP',
  BALANCE_LOW: 'BALANCE_LOW',
} as const;
import {
  ERROR_MESSAGES,
  BALANCE_THRESHOLDS,
  FINANCIAL_PRECISION,
} from '../constants/finance.constants';

@Injectable()
export class BalanceService {
  constructor(
    @InjectRepository(PrepaidBalance)
    private balanceRepository: Repository<PrepaidBalance>,
    @InjectRepository(PrepaidTransaction)
    private transactionRepository: Repository<PrepaidTransaction>,
    private notificationsService: NotificationsService,
    private dataSource: DataSource,
  ) {}

  async getBalance(userId: string): Promise<PrepaidBalance> {
    const balance = await this.balanceRepository.findOne({
      where: { userId },
      relations: ['user'],
    });

    if (!balance) {
      throw new NotFoundException(ERROR_MESSAGES.BALANCE_NOT_FOUND);
    }

    return balance;
  }

  async getOrCreateBalance(
    userId: string,
    userType: UserRole,
  ): Promise<PrepaidBalance> {
    let balance = await this.balanceRepository.findOne({
      where: { userId },
    });

    if (!balance) {
      balance = this.balanceRepository.create({
        userId,
        userType,
        currentBalance: BALANCE_THRESHOLDS.ZERO_BALANCE,
        availableBalance: BALANCE_THRESHOLDS.ZERO_BALANCE,
        safetyBalance: BALANCE_THRESHOLDS.SAFETY_BALANCE_DEFAULT,
        balanceStatus: BalanceStatus.NORMAL,
      });

      try {
        balance.validateUserType();
        balance = await this.balanceRepository.save(balance);
      } catch (error) {
        throw new BadRequestException(error.message);
      }
    }

    return balance;
  }

  async topupBalance(
    userId: string,
    amount: string,
    referenceId?: string,
    description?: string,
  ): Promise<{ balance: PrepaidBalance; transaction: PrepaidTransaction }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await this.getOrCreateBalance(userId, UserRole.SUPPLIER);
      const balanceBefore = balance.currentBalance;

      balance.topup(amount);
      const updatedBalance = await queryRunner.manager.save(balance);

      const transaction = balance.createTransaction(
        TransactionType.TOPUP,
        amount,
        balanceBefore,
        updatedBalance.currentBalance,
        new Date(),
        referenceId,
        'PAYMENT',
        description || '預付餘額充值',
      );

      const savedTransaction = await queryRunner.manager.save(transaction);

      await queryRunner.commitTransaction();

      await this.sendTopupNotification(
        userId,
        amount,
        updatedBalance.currentBalance,
      );

      return {
        balance: updatedBalance,
        transaction: savedTransaction,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(error.message);
    } finally {
      await queryRunner.release();
    }
  }

  async deductBalance(
    userId: string,
    amount: string,
    referenceId?: string,
    referenceType?: string,
    description?: string,
  ): Promise<{ balance: PrepaidBalance; transaction: PrepaidTransaction }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await this.getBalance(userId);
      const balanceBefore = balance.currentBalance;

      balance.deduct(amount);
      const updatedBalance = await queryRunner.manager.save(balance);

      const transaction = balance.createTransaction(
        TransactionType.DEDUCTION,
        amount,
        balanceBefore,
        updatedBalance.currentBalance,
        new Date(),
        referenceId,
        referenceType,
        description || '預付餘額扣款',
      );

      const savedTransaction = await queryRunner.manager.save(transaction);

      await queryRunner.commitTransaction();

      if (updatedBalance.needsRecharge()) {
        await this.sendLowBalanceNotification(
          userId,
          updatedBalance.currentBalance,
        );
      }

      return {
        balance: updatedBalance,
        transaction: savedTransaction,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(error.message);
    } finally {
      await queryRunner.release();
    }
  }

  async checkBalanceSufficiency(
    userId: string,
    amount: string,
  ): Promise<boolean> {
    const balance = await this.getBalance(userId);
    return balance.hasSufficientBalance(amount);
  }

  async getTransactions(
    userId: string,
    filters?: {
      transactionType?: TransactionType;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      offset?: number;
    },
  ): Promise<{ transactions: PrepaidTransaction[]; total: number }> {
    const query = this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId })
      .orderBy('transaction.transactionDate', 'DESC');

    if (filters?.transactionType) {
      query.andWhere('transaction.transactionType = :transactionType', {
        transactionType: filters.transactionType,
      });
    }

    if (filters?.startDate) {
      query.andWhere('transaction.transactionDate >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters?.endDate) {
      query.andWhere('transaction.transactionDate <= :endDate', {
        endDate: filters.endDate,
      });
    }

    const total = await query.getCount();

    if (filters?.limit) {
      query.limit(filters.limit);
    }

    if (filters?.offset) {
      query.offset(filters.offset);
    }

    const transactions = await query.getMany();

    return { transactions, total };
  }

  async getBalanceSummary(userId: string): Promise<{
    currentBalance: string;
    availableBalance: string;
    safetyBalance: string;
    balanceStatus: BalanceStatus;
    lastTopupAt?: Date;
    lastDeductionAt?: Date;
    needsRecharge: boolean;
  }> {
    const balance = await this.getBalance(userId);

    return {
      currentBalance: balance.currentBalance,
      availableBalance: balance.availableBalance,
      safetyBalance: balance.safetyBalance,
      balanceStatus: balance.balanceStatus,
      lastTopupAt: balance.lastTopupAt,
      lastDeductionAt: balance.lastDeductionAt,
      needsRecharge: balance.needsRecharge(),
    };
  }

  async updateSafetyBalance(
    userId: string,
    safetyBalance: string,
  ): Promise<PrepaidBalance> {
    const balance = await this.getBalance(userId);

    const safetyNum = parseFloat(safetyBalance);
    if (isNaN(safetyNum) || safetyNum < 0) {
      throw new BadRequestException(ERROR_MESSAGES.INVALID_AMOUNT);
    }

    balance.safetyBalance = safetyNum.toFixed(FINANCIAL_PRECISION.SCALE);
    balance.updateCalculatedFields();

    return this.balanceRepository.save(balance);
  }

  async getUsersWithLowBalance(): Promise<PrepaidBalance[]> {
    return this.balanceRepository
      .createQueryBuilder('balance')
      .where('balance.balanceStatus IN (:...statuses)', {
        statuses: [BalanceStatus.LOW, BalanceStatus.INSUFFICIENT],
      })
      .leftJoinAndSelect('balance.user', 'user')
      .orderBy('balance.currentBalance', 'ASC')
      .getMany();
  }

  private async sendTopupNotification(
    userId: string,
    amount: string,
    newBalance: string,
  ): Promise<void> {
    await this.notificationsService.create({
      userId,
      userType: UserRole.SUPPLIER, // 預設為 SUPPLIER，實際應從用戶資料獲取
      title: '餘額充值成功',
      message: `您已成功充值 ${amount} 元，當前餘額為 ${newBalance} 元`,
    });
  }

  private async sendLowBalanceNotification(
    userId: string,
    currentBalance: string,
  ): Promise<void> {
    await this.notificationsService.create({
      userId,
      userType: UserRole.SUPPLIER, // 預設為 SUPPLIER，實際應從用戶資料獲取
      title: '餘額不足提醒',
      message: `您的預付餘額已低於安全餘額，當前餘額為 ${currentBalance} 元，請及時充值`,
    });
  }
}
