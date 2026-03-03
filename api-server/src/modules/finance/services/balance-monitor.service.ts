import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import { NotificationsService } from '../../notifications/notifications.service';
import { BALANCE_THRESHOLDS } from '../constants/finance.constants';

@Injectable()
export class BalanceMonitorService {
  private readonly logger = new Logger(BalanceMonitorService.name);

  constructor(
    @InjectRepository(PrepaidBalance)
    private balanceRepository: Repository<PrepaidBalance>,
    private notificationsService: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async monitorBalances() {
    this.logger.log('開始檢查用戶餘額狀態...');

    try {
      const safetyThreshold = parseFloat(
        BALANCE_THRESHOLDS.SAFETY_BALANCE_DEFAULT,
      );

      let lowBalanceCount = 0;
      let page = 1;
      const pageSize = 100;
      let hasMore = true;

      while (hasMore) {
        const allBalances = await this.balanceRepository.find({
          relations: ['user'],
          skip: (page - 1) * pageSize,
          take: pageSize,
        });

        if (allBalances.length === 0) {
          hasMore = false;
          break;
        }

        for (const balance of allBalances) {
          const availableBalance = parseFloat(balance.availableBalance);
          if (availableBalance < safetyThreshold) {
            await this.handleLowBalance(balance, safetyThreshold);
            lowBalanceCount++;
          }
        }

        page++;
        if (allBalances.length < pageSize) {
          hasMore = false;
        }
      }

      this.logger.log(`餘額檢查完成，發現 ${lowBalanceCount} 個低餘額用戶`);
    } catch (error) {
      this.logger.error('餘額監控失敗', error.stack);
    }
  }

  private async handleLowBalance(balance: PrepaidBalance, threshold: number) {
    const availableBalance = parseFloat(balance.availableBalance);
    this.logger.warn(
      `用戶 ${balance.userId} 餘額低於安全閾值: ${availableBalance} < ${threshold}`,
    );

    await this.notificationsService.create({
      userId: balance.userId,
      userType: balance.userType,
      title: '餘額不足提醒',
      message: `您的預付餘額 ${availableBalance.toFixed(2)} 元低於安全閾值 ${threshold.toFixed(2)} 元，請及時充值`,
    });

    this.logger.log(`已發送低餘額通知給用戶 ${balance.userId}`);
  }

  async getBalanceAlerts(): Promise<
    Array<{
      userId: string;
      balance: number;
      threshold: number;
      status: string;
    }>
  > {
    const safetyThreshold = parseFloat(
      BALANCE_THRESHOLDS.SAFETY_BALANCE_DEFAULT,
    );
    const allBalances = await this.balanceRepository.find({
      relations: ['user'],
    });

    const lowBalances = allBalances.filter((balance) => {
      const availableBalance = parseFloat(balance.availableBalance);
      return availableBalance < safetyThreshold;
    });

    return lowBalances.map((balance) => {
      const availableBalance = parseFloat(balance.availableBalance);
      return {
        userId: balance.userId,
        balance: availableBalance,
        threshold: safetyThreshold,
        status: availableBalance <= 0 ? 'CRITICAL' : 'WARNING',
      };
    });
  }
}
