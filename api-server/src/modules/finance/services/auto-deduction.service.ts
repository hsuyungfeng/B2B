import { Decimal } from 'decimal.js';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  MonthlyPlatformFee,
  MonthlyPlatformFeeStatus,
} from '../entities/monthly-platform-fee.entity';
import {
  PrepaidTransaction,
  TransactionType,
} from '../entities/prepaid-transaction.entity';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import { BalanceService } from './balance.service';
import { NotificationsService } from '../../notifications/notifications.service';
import {
  MONTHLY_PLATFORM_FEE,
  ERROR_MESSAGES,
} from '../constants/finance.constants';

@Injectable()
export class AutoDeductionService {
  private readonly logger = new Logger(AutoDeductionService.name);

  constructor(
    @InjectRepository(MonthlyPlatformFee)
    private monthlyFeeRepository: Repository<MonthlyPlatformFee>,
    @InjectRepository(PrepaidTransaction)
    private transactionRepository: Repository<PrepaidTransaction>,
    @InjectRepository(PrepaidBalance)
    private balanceRepository: Repository<PrepaidBalance>,
    private balanceService: BalanceService,
    private notificationsService: NotificationsService,
    private dataSource: DataSource,
  ) {}

  @Cron('0 0 2 * *') // 每月2日00:00
  async processMonthlyDeductions() {
    this.logger.log('開始處理每月自動扣費...');

    try {
      const currentMonth = new Date();
      currentMonth.setDate(1);

      const pendingFees = await this.monthlyFeeRepository.find({
        where: {
          month: currentMonth,
          status: MonthlyPlatformFeeStatus.PENDING,
        },
        relations: ['user'],
      });

      this.logger.log(`找到 ${pendingFees.length} 筆待處理費用`);

      for (const fee of pendingFees) {
        await this.processSingleDeduction(fee);
      }

      this.logger.log('每月自動扣費處理完成');
    } catch (error) {
      this.logger.error('自動扣費處理失敗', error.stack);
    }
  }

  private async processSingleDeduction(fee: MonthlyPlatformFee) {
    const queryRunner = this.dataSource.createQueryRunner();

    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();

      const balance = await queryRunner.manager.findOne(PrepaidBalance, {
        where: { userId: fee.userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        this.logger.warn(`用戶 ${fee.userId} 無餘額記錄，跳過扣費`);
        return;
      }

      const feeAmountDecimal = new Decimal(fee.feeAmount);
      const availableBalanceDecimal = new Decimal(balance.availableBalance);
      const currentBalanceDecimal = new Decimal(balance.currentBalance);

      if (availableBalanceDecimal.lessThan(feeAmountDecimal)) {
        await this.handleInsufficientBalance(fee, balance);
        await queryRunner.commitTransaction();
        return;
      }

      const newAvailableBalance = availableBalanceDecimal.minus(feeAmountDecimal);
      const newCurrentBalance = currentBalanceDecimal.minus(feeAmountDecimal);
      
      balance.availableBalance = newAvailableBalance.toFixed(2);
      balance.currentBalance = newCurrentBalance.toFixed(2);
      balance.updatedAt = new Date();
      await queryRunner.manager.save(balance);

      fee.status = MonthlyPlatformFeeStatus.PAID;
      fee.paidAt = new Date();
      fee.deductionAttempts = (fee.deductionAttempts || 0) + 1;
      await queryRunner.manager.save(fee);

      const transaction = this.transactionRepository.create({
        userId: fee.userId,
        transactionType: TransactionType.DEDUCTION,
        amount: fee.feeAmount,
        balanceBefore: currentBalanceDecimal.toFixed(2),
        balanceAfter: newCurrentBalance.toFixed(2),
        referenceType: 'monthly_fee',
        referenceId: fee.id,
        description: `月平台費扣款 - ${fee.month.toISOString().slice(0, 7)}`,
        transactionDate: new Date(),
      });
      await queryRunner.manager.save(transaction);

      await queryRunner.commitTransaction();

      this.logger.log(`成功扣款用戶 ${fee.userId} 月平台費 ${fee.feeAmount}`);

      await this.notificationsService.create({
        userId: fee.userId,
        userType: fee.userType,
        title: '月平台費扣款成功',
        message: `您的月平台費 ${fee.feeAmount} 元已從預付餘額扣除`,
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`用戶 ${fee.userId} 扣款失敗`, error.stack);

      fee.deductionAttempts = (fee.deductionAttempts || 0) + 1;

      if (
        fee.deductionAttempts >= MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS
      ) {
        fee.status = MonthlyPlatformFeeStatus.FAILED;
        this.logger.warn(`用戶 ${fee.userId} 已達最大扣款嘗試次數`);
      }

      await this.monthlyFeeRepository.save(fee);
    } finally {
      await queryRunner.release();
    }
  }

  private async handleInsufficientBalance(
    fee: MonthlyPlatformFee,
    balance: PrepaidBalance,
  ) {
    fee.deductionAttempts = (fee.deductionAttempts || 0) + 1;

    if (fee.deductionAttempts >= MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS) {
      fee.status = MonthlyPlatformFeeStatus.FAILED;
      this.logger.warn(`用戶 ${fee.userId} 餘額不足且已達最大嘗試次數`);
    } else {
      this.logger.warn(`用戶 ${fee.userId} 餘額不足，將重試`);
    }

    await this.monthlyFeeRepository.save(fee);

    await this.notificationsService.create({
      userId: fee.userId,
      userType: fee.userType,
      title: '餘額不足通知',
      message: `您的餘額不足支付月平台費 ${fee.feeAmount} 元，請及時充值`,
    });
  }

  async retryFailedDeductions() {
    this.logger.log('開始重試失敗的扣款...');

    const failedFees = await this.monthlyFeeRepository.find({
      where: {
        status: MonthlyPlatformFeeStatus.FAILED,
        deductionAttempts: MONTHLY_PLATFORM_FEE.MAX_DEDUCTION_ATTEMPTS - 1, // 小於最大嘗試次數
      },
    });

    this.logger.log(`找到 ${failedFees.length} 筆失敗扣款可重試`);

    for (const fee of failedFees) {
      await this.processSingleDeduction(fee);
    }

    this.logger.log('失敗扣款重試完成');
  }
}
