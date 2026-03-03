import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  MonthlyPlatformFee,
  MonthlyPlatformFeeStatus,
} from '../entities/monthly-platform-fee.entity';
import { MonthlyRevenueSummary } from '../entities/monthly-revenue-summary.entity';
import { IndividualRevenueDetail } from '../entities/individual-revenue-detail.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { FeeCalculationService } from './fee-calculation.service';
import { RevenueCalculationService } from './revenue-calculation.service';

@Injectable()
export class FeeCalculationScheduler {
  private readonly logger = new Logger(FeeCalculationScheduler.name);

  constructor(
    @InjectRepository(MonthlyPlatformFee)
    private monthlyFeeRepository: Repository<MonthlyPlatformFee>,
    @InjectRepository(MonthlyRevenueSummary)
    private revenueSummaryRepository: Repository<MonthlyRevenueSummary>,
    @InjectRepository(IndividualRevenueDetail)
    private revenueDetailRepository: Repository<IndividualRevenueDetail>,
    private feeCalculationService: FeeCalculationService,
    private revenueCalculationService: RevenueCalculationService,
  ) {}

  @Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
  async scheduleMonthlyFeeCalculation() {
    this.logger.log('開始排程每月費用計算...');

    try {
      const previousMonth = this.getPreviousMonth();
      this.logger.log(`計算月份: ${previousMonth.toISOString().slice(0, 7)}`);

      await this.calculateMonthlyRevenues(previousMonth);
      await this.calculateMonthlyFees(previousMonth);

      this.logger.log('每月費用計算排程完成');
    } catch (error) {
      this.logger.error('費用計算排程失敗', error.stack);
    }
  }

  private getPreviousMonth(): Date {
    const now = new Date();
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return previousMonth;
  }

  private async calculateMonthlyRevenues(month: Date) {
    const monthStr = month.toISOString().slice(0, 7);
    this.logger.log(`計算 ${monthStr} 月份營業額...`);

    try {
      await this.revenueCalculationService.calculateMonthlyRevenue(monthStr);
      this.logger.log(`營業額計算完成`);
    } catch (error) {
      if (error.message.includes('已計算')) {
        this.logger.log(`月份 ${monthStr} 的營業額已計算，跳過`);
      } else {
        this.logger.error(`營業額計算失敗: ${error.message}`);
      }
    }
  }

  private async calculateMonthlyFees(month: Date) {
    const monthStr = month.toISOString().slice(0, 7);
    this.logger.log(`計算 ${monthStr} 月份平台費...`);

    const revenueDetails = await this.revenueDetailRepository.find({
      where: { revenueDate: month },
      relations: ['user'],
    });

    this.logger.log(`為 ${revenueDetails.length} 個用戶計算平台費`);

    let feesCreated = 0;
    let feesSkipped = 0;

    for (const detail of revenueDetails) {
      try {
        if (
          detail.userType !== UserRole.LEADER &&
          detail.userType !== UserRole.SUPPLIER
        ) {
          continue;
        }

        const existingFee = await this.monthlyFeeRepository.findOne({
          where: {
            userId: detail.userId,
            month,
          },
        });

        if (existingFee) {
          feesSkipped++;
          continue;
        }

        const revenueAmount = parseFloat(detail.revenueAmount);
        const fee =
          await this.feeCalculationService.calculateMonthlyPlatformFee(
            detail.userId,
            detail.userType,
            monthStr,
            revenueAmount,
          );

        await this.monthlyFeeRepository.save(fee);
        feesCreated++;

        this.logger.log(
          `用戶 ${detail.userId} 平台費計算完成: ${fee.feeAmount} 元`,
        );
      } catch (error) {
        if (error.message.includes('已計算')) {
          feesSkipped++;
        } else {
          this.logger.error(
            `用戶 ${detail.userId} 平台費計算失敗`,
            error.stack,
          );
        }
      }
    }

    this.logger.log(
      `平台費計算完成: 新增 ${feesCreated} 筆，跳過 ${feesSkipped} 筆`,
    );
  }

  async getMonthlyCalculationStatus(month: string): Promise<{
    revenueCalculated: boolean;
    feesCalculated: boolean;
    totalUsers: number;
    feesPending: number;
    feesPaid: number;
  }> {
    const monthDate = new Date(`${month}-01`);

    const revenueSummary = await this.revenueSummaryRepository.findOne({
      where: { month: monthDate },
    });

    const fees = await this.monthlyFeeRepository.find({
      where: { month: monthDate },
    });

    const revenueDetails = await this.revenueDetailRepository.count({
      where: { revenueDate: monthDate },
    });

    return {
      revenueCalculated: !!revenueSummary,
      feesCalculated: fees.length > 0,
      totalUsers: revenueDetails,
      feesPending: fees.filter(
        (f) => f.status === MonthlyPlatformFeeStatus.PENDING,
      ).length,
      feesPaid: fees.filter((f) => f.status === MonthlyPlatformFeeStatus.PAID)
        .length,
    };
  }
}
