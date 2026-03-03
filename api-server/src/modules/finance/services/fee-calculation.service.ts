import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MonthlyPlatformFee,
  MonthlyPlatformFeeStatus,
} from '../entities/monthly-platform-fee.entity';
import {
  AccountActivationFee,
  ActivationFeeStatus,
  PaymentMethod,
} from '../entities/account-activation-fee.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { BalanceService } from './balance.service';
import {
  ERROR_MESSAGES,
  FEE_CONFIG,
  FINANCIAL_PRECISION,
} from '../constants/finance.constants';

@Injectable()
export class FeeCalculationService {
  constructor(
    @InjectRepository(MonthlyPlatformFee)
    private monthlyFeeRepository: Repository<MonthlyPlatformFee>,
    @InjectRepository(AccountActivationFee)
    private activationFeeRepository: Repository<AccountActivationFee>,
    private balanceService: BalanceService,
  ) {}

  async calculateMonthlyPlatformFee(
    userId: string,
    userType: UserRole,
    month: string,
    orderTotal: number,
  ): Promise<MonthlyPlatformFee> {
    const feeRate = this.getMonthlyFeeRate(userType);
    const monthDate = new Date(`${month}-01`);

    const existingFee = await this.monthlyFeeRepository.findOne({
      where: { userId, month: monthDate },
    });

    if (existingFee) {
      throw new BadRequestException(ERROR_MESSAGES.MONTHLY_FEE_ALREADY_EXISTS);
    }

    const dueDate = this.calculateDueDate(month);

    const fee = MonthlyPlatformFee.create(
      userId,
      userType,
      monthDate,
      orderTotal,
      feeRate,
      dueDate,
    );

    return this.monthlyFeeRepository.save(fee);
  }

  async calculateActivationFee(
    userId: string,
    userType: UserRole,
  ): Promise<AccountActivationFee> {
    const existingFee = await this.activationFeeRepository.findOne({
      where: { userId },
    });

    if (existingFee) {
      throw new BadRequestException(
        ERROR_MESSAGES.ACTIVATION_FEE_ALREADY_EXISTS,
      );
    }

    const fee = AccountActivationFee.create(userId, userType);
    return this.activationFeeRepository.save(fee);
  }

  async payMonthlyFee(feeId: string): Promise<MonthlyPlatformFee> {
    const fee = await this.monthlyFeeRepository.findOne({
      where: { id: feeId },
    });

    if (!fee) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_NOT_FOUND);
    }

    if (fee.isPaid()) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_ALREADY_PAID);
    }

    const hasSufficientBalance =
      await this.balanceService.checkBalanceSufficiency(
        fee.userId,
        fee.feeAmount,
      );

    if (!hasSufficientBalance) {
      throw new BadRequestException(
        ERROR_MESSAGES.INSUFFICIENT_BALANCE_FOR_FEE,
      );
    }

    await this.balanceService.deductBalance(
      fee.userId,
      fee.feeAmount,
      feeId,
      'MONTHLY_FEE',
      `支付 ${fee.month.toISOString().slice(0, 7)} 月平台費`,
    );

    fee.markAsPaid(feeId);

    return this.monthlyFeeRepository.save(fee);
  }

  async payActivationFee(feeId: string): Promise<AccountActivationFee> {
    const fee = await this.activationFeeRepository.findOne({
      where: { id: feeId },
    });

    if (!fee) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_NOT_FOUND);
    }

    if (fee.isPaid()) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_ALREADY_PAID);
    }

    const hasSufficientBalance =
      await this.balanceService.checkBalanceSufficiency(fee.userId, fee.amount);

    if (!hasSufficientBalance) {
      throw new BadRequestException(
        ERROR_MESSAGES.INSUFFICIENT_BALANCE_FOR_FEE,
      );
    }

    await this.balanceService.deductBalance(
      fee.userId,
      fee.amount,
      feeId,
      'ACTIVATION_FEE',
      '支付帳戶開通費',
    );

    fee.markAsPaid(PaymentMethod.PREPAID_BALANCE, feeId);

    return this.activationFeeRepository.save(fee);
  }

  async getMonthlyFees(filters?: {
    userId?: string;
    userType?: UserRole;
    status?: MonthlyPlatformFeeStatus;
    month?: string;
    startMonth?: string;
    endMonth?: string;
  }): Promise<MonthlyPlatformFee[]> {
    const query = this.monthlyFeeRepository
      .createQueryBuilder('fee')
      .leftJoinAndSelect('fee.user', 'user')
      .orderBy('fee.month', 'DESC');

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

    if (filters?.month) {
      const monthDate = new Date(`${filters.month}-01`);
      query.andWhere('fee.month = :month', { month: monthDate });
    }

    if (filters?.startMonth) {
      const startMonthDate = new Date(`${filters.startMonth}-01`);
      query.andWhere('fee.month >= :startMonth', {
        startMonth: startMonthDate,
      });
    }

    if (filters?.endMonth) {
      const endMonthDate = new Date(`${filters.endMonth}-01`);
      endMonthDate.setMonth(endMonthDate.getMonth() + 1);
      query.andWhere('fee.month < :endMonth', { endMonth: endMonthDate });
    }

    return query.getMany();
  }

  async getActivationFees(filters?: {
    userId?: string;
    userType?: UserRole;
    status?: ActivationFeeStatus;
  }): Promise<AccountActivationFee[]> {
    const query = this.activationFeeRepository
      .createQueryBuilder('fee')
      .leftJoinAndSelect('fee.user', 'user')
      .orderBy('fee.createdAt', 'DESC');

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

    return query.getMany();
  }

  async getFeeStats(month?: string): Promise<{
    totalUnpaid: number;
    totalPaid: number;
    totalAmount: number;
    totalUsers: number;
  }> {
    const query = this.monthlyFeeRepository.createQueryBuilder('fee');

    if (month) {
      const monthDate = new Date(`${month}-01`);
      query.where('fee.month = :month', { month: monthDate });
    }

    const fees = await query.getMany();

    const uniqueUsers = new Set(fees.map((f) => f.userId));

    const totalUnpaid = fees.filter(
      (f) =>
        f.isPending() ||
        f.isProcessing() ||
        f.isFailed() ||
        f.isInsufficientBalance(),
    ).length;
    const totalPaid = fees.filter((f) => f.isPaid()).length;
    const totalAmount = fees
      .filter((f) => f.isPaid())
      .reduce((sum, f) => sum + parseFloat(f.feeAmount), 0);

    return {
      totalUnpaid,
      totalPaid,
      totalAmount,
      totalUsers: uniqueUsers.size,
    };
  }

  async markMonthlyFeeAsOverdue(feeId: string): Promise<MonthlyPlatformFee> {
    const fee = await this.monthlyFeeRepository.findOne({
      where: { id: feeId },
    });

    if (!fee) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_NOT_FOUND);
    }

    if (fee.isPaid()) {
      throw new BadRequestException(ERROR_MESSAGES.FEE_ALREADY_PAID);
    }

    // 標記為逾期（在 MonthlyPlatformFee 中沒有專門的 OVERDUE 狀態，我們可以標記為 FAILED）
    fee.markAsFailed('逾期未支付');

    return this.monthlyFeeRepository.save(fee);
  }

  async checkOverdueFees(): Promise<MonthlyPlatformFee[]> {
    const currentDate = new Date();
    const overdueFees = await this.monthlyFeeRepository
      .createQueryBuilder('fee')
      .where('fee.status IN (:...statuses)', {
        statuses: [
          MonthlyPlatformFeeStatus.PENDING,
          MonthlyPlatformFeeStatus.PROCESSING,
        ],
      })
      .andWhere('fee.dueDate < :currentDate', { currentDate })
      .getMany();

    for (const fee of overdueFees) {
      fee.markAsFailed('逾期未支付');
      await this.monthlyFeeRepository.save(fee);
    }

    return overdueFees;
  }

  private getMonthlyFeeRate(userType: UserRole): number {
    switch (userType) {
      case UserRole.SUPPLIER:
        return FEE_CONFIG.MONTHLY_FEE_RATES.SUPPLIER;
      case UserRole.LEADER:
        return FEE_CONFIG.MONTHLY_FEE_RATES.LEADER;
      default:
        throw new BadRequestException(ERROR_MESSAGES.INVALID_USER_TYPE_FOR_FEE);
    }
  }

  private getActivationFeeAmount(userType: UserRole): number {
    switch (userType) {
      case UserRole.SUPPLIER:
        return FEE_CONFIG.ACTIVATION_FEES.SUPPLIER;
      case UserRole.LEADER:
        return FEE_CONFIG.ACTIVATION_FEES.LEADER;
      default:
        throw new BadRequestException(ERROR_MESSAGES.INVALID_USER_TYPE_FOR_FEE);
    }
  }

  private calculateDueDate(month: string): Date {
    const [year, monthNum] = month.split('-').map(Number);
    const dueDate = new Date(year, monthNum - 1, 15); // 每月15日為繳費截止日
    return dueDate;
  }
}
