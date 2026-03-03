import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { MonthlyRevenueSummary } from '../entities/monthly-revenue-summary.entity';
import { IndividualRevenueDetail } from '../entities/individual-revenue-detail.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import {
  ERROR_MESSAGES,
  FINANCIAL_PRECISION,
} from '../constants/finance.constants';

@Injectable()
export class RevenueCalculationService {
  constructor(
    @InjectRepository(MonthlyRevenueSummary)
    private revenueSummaryRepository: Repository<MonthlyRevenueSummary>,
    @InjectRepository(IndividualRevenueDetail)
    private revenueDetailRepository: Repository<IndividualRevenueDetail>,
    private dataSource: DataSource,
  ) {}

  async calculateMonthlyRevenue(month: string): Promise<any> {
    const monthDate = new Date(`${month}-01`);

    const existingSummary = await this.revenueSummaryRepository.findOne({
      where: { month: monthDate } as any,
    });

    if (existingSummary) {
      throw new BadRequestException(
        ERROR_MESSAGES.REVENUE_SUMMARY_ALREADY_EXISTS,
      );
    }

    const b2bRevenue = await this.calculateB2bRevenue(month);
    const b2cRevenue = await this.calculateB2cRevenue(month);
    const totalRevenue = b2bRevenue + b2cRevenue;

    const summary = new MonthlyRevenueSummary();
    (summary as any).month = monthDate;
    (summary as any).b2bRevenue = b2bRevenue.toFixed(FINANCIAL_PRECISION.SCALE);
    (summary as any).b2cRevenue = b2cRevenue.toFixed(FINANCIAL_PRECISION.SCALE);
    (summary as any).totalRevenue = totalRevenue.toFixed(
      FINANCIAL_PRECISION.SCALE,
    );

    return this.revenueSummaryRepository.save(summary);
  }

  async calculateIndividualRevenue(
    userId: string,
    userType: UserRole,
    month: string,
  ): Promise<any> {
    const monthDate = new Date(`${month}-01`);

    const existingDetail = await this.revenueDetailRepository.findOne({
      where: { userId, month: monthDate } as any,
    });

    if (existingDetail) {
      throw new BadRequestException(
        ERROR_MESSAGES.REVENUE_DETAIL_ALREADY_EXISTS,
      );
    }

    let revenue = 0;

    if (userType === UserRole.SUPPLIER) {
      revenue = await this.calculateSupplierRevenue(userId, month);
    } else if (userType === UserRole.LEADER) {
      revenue = await this.calculateLeaderRevenue(userId, month);
    } else if (userType === UserRole.CONSUMER) {
      revenue = await this.calculateConsumerRevenue(userId, month);
    } else {
      throw new BadRequestException(
        ERROR_MESSAGES.INVALID_USER_TYPE_FOR_REVENUE,
      );
    }

    const detail = new IndividualRevenueDetail();
    (detail as any).userId = userId;
    (detail as any).userType = userType;
    (detail as any).month = monthDate;
    (detail as any).revenue = revenue.toFixed(FINANCIAL_PRECISION.SCALE);

    return this.revenueDetailRepository.save(detail);
  }

  async getMonthlyRevenueSummary(month: string): Promise<any> {
    const monthDate = new Date(`${month}-01`);
    const summary = await this.revenueSummaryRepository.findOne({
      where: { month: monthDate } as any,
    });

    if (!summary) {
      throw new BadRequestException(ERROR_MESSAGES.REVENUE_SUMMARY_NOT_FOUND);
    }

    return summary;
  }

  async getRevenueSummaries(filters?: {
    startMonth?: string;
    endMonth?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ summaries: any[]; total: number }> {
    const query = this.revenueSummaryRepository
      .createQueryBuilder('summary')
      .orderBy('summary.month', 'DESC');

    if (filters?.startMonth) {
      const startMonthDate = new Date(`${filters.startMonth}-01`);
      query.andWhere('summary.month >= :startMonth', {
        startMonth: startMonthDate,
      });
    }

    if (filters?.endMonth) {
      const endMonthDate = new Date(`${filters.endMonth}-01`);
      endMonthDate.setMonth(endMonthDate.getMonth() + 1);
      query.andWhere('summary.month < :endMonth', {
        endMonth: endMonthDate,
      });
    }

    const total = await query.getCount();

    if (filters?.limit) {
      query.limit(filters.limit);
    }

    if (filters?.offset) {
      query.offset(filters.offset);
    }

    const summaries = await query.getMany();

    return { summaries, total };
  }

  async getIndividualRevenueDetails(filters?: {
    userId?: string;
    userType?: UserRole;
    month?: string;
    startMonth?: string;
    endMonth?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ details: any[]; total: number }> {
    const query = this.revenueDetailRepository
      .createQueryBuilder('detail')
      .leftJoinAndSelect('detail.user', 'user')
      .orderBy('detail.month', 'DESC');

    if (filters?.userId) {
      query.andWhere('detail.userId = :userId', { userId: filters.userId });
    }

    if (filters?.userType) {
      query.andWhere('detail.userType = :userType', {
        userType: filters.userType,
      });
    }

    if (filters?.month) {
      const monthDate = new Date(`${filters.month}-01`);
      query.andWhere('detail.month = :month', { month: monthDate });
    }

    if (filters?.startMonth) {
      const startMonthDate = new Date(`${filters.startMonth}-01`);
      query.andWhere('detail.month >= :startMonth', {
        startMonth: startMonthDate,
      });
    }

    if (filters?.endMonth) {
      const endMonthDate = new Date(`${filters.endMonth}-01`);
      endMonthDate.setMonth(endMonthDate.getMonth() + 1);
      query.andWhere('detail.month < :endMonth', {
        endMonth: endMonthDate,
      });
    }

    const total = await query.getCount();

    if (filters?.limit) {
      query.limit(filters.limit);
    }

    if (filters?.offset) {
      query.offset(filters.offset);
    }

    const details = await query.getMany();

    return { details, total };
  }

  async getRevenueStats(
    startMonth?: string,
    endMonth?: string,
  ): Promise<{
    totalRevenue: number;
    averageMonthlyRevenue: number;
    highestMonth: string;
    highestRevenue: number;
    growthRate?: number;
  }> {
    const query = this.revenueSummaryRepository
      .createQueryBuilder('summary')
      .orderBy('summary.month', 'ASC');

    if (startMonth) {
      const startMonthDate = new Date(`${startMonth}-01`);
      query.andWhere('summary.month >= :startMonth', {
        startMonth: startMonthDate,
      });
    }

    if (endMonth) {
      const endMonthDate = new Date(`${endMonth}-01`);
      endMonthDate.setMonth(endMonthDate.getMonth() + 1);
      query.andWhere('summary.month < :endMonth', { endMonth: endMonthDate });
    }

    const summaries = await query.getMany();

    if (summaries.length === 0) {
      return {
        totalRevenue: 0,
        averageMonthlyRevenue: 0,
        highestMonth: '',
        highestRevenue: 0,
      };
    }

    const totalRevenue = summaries.reduce(
      (sum, s: any) => sum + parseFloat(s.totalRevenue || '0'),
      0,
    );

    const averageMonthlyRevenue = totalRevenue / summaries.length;

    let highestMonth = summaries[0].month.toISOString().slice(0, 7);
    let highestRevenue = parseFloat((summaries[0] as any).totalRevenue || '0');

    for (const summary of summaries) {
      const revenue = parseFloat((summary as any).totalRevenue || '0');
      if (revenue > highestRevenue) {
        highestRevenue = revenue;
        highestMonth = summary.month.toISOString().slice(0, 7);
      }
    }

    let growthRate: number | undefined;
    if (summaries.length >= 2) {
      const firstRevenue = parseFloat(
        (summaries[0] as any).totalRevenue || '0',
      );
      const lastRevenue = parseFloat(
        (summaries[summaries.length - 1] as any).totalRevenue || '0',
      );
      growthRate = ((lastRevenue - firstRevenue) / firstRevenue) * 100;
    }

    return {
      totalRevenue,
      averageMonthlyRevenue,
      highestMonth,
      highestRevenue,
      growthRate,
    };
  }

  async recalculateRevenue(month: string): Promise<any> {
    const monthDate = new Date(`${month}-01`);
    const summary = await this.revenueSummaryRepository.findOne({
      where: { month: monthDate } as any,
    });

    if (!summary) {
      throw new BadRequestException(ERROR_MESSAGES.REVENUE_SUMMARY_NOT_FOUND);
    }

    const b2bRevenue = await this.calculateB2bRevenue(month);
    const b2cRevenue = await this.calculateB2cRevenue(month);
    const totalRevenue = b2bRevenue + b2cRevenue;

    (summary as any).b2bRevenue = b2bRevenue.toFixed(FINANCIAL_PRECISION.SCALE);
    (summary as any).b2cRevenue = b2cRevenue.toFixed(FINANCIAL_PRECISION.SCALE);
    (summary as any).totalRevenue = totalRevenue.toFixed(
      FINANCIAL_PRECISION.SCALE,
    );

    return this.revenueSummaryRepository.save(summary);
  }

  private async calculateB2bRevenue(month: string): Promise<number> {
    const monthDate = new Date(`${month}-01`);
    const nextMonth = new Date(monthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(total_amount::numeric), 0) as total
       FROM b2b_orders
       WHERE created_at >= $1 AND created_at < $2
       AND status = 'COMPLETED'`,
      [monthDate, nextMonth],
    );

    return parseFloat(result[0]?.total || '0');
  }

  private async calculateB2cRevenue(month: string): Promise<number> {
    const monthDate = new Date(`${month}-01`);
    const nextMonth = new Date(monthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(total_amount::numeric), 0) as total
       FROM b2c_orders
       WHERE created_at >= $1 AND created_at < $2
       AND status = 'COMPLETED'`,
      [monthDate, nextMonth],
    );

    return parseFloat(result[0]?.total || '0');
  }

  private async calculateSupplierRevenue(
    userId: string,
    month: string,
  ): Promise<number> {
    const monthDate = new Date(`${month}-01`);
    const nextMonth = new Date(monthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(total_amount::numeric), 0) as total
       FROM b2b_orders
       WHERE supplier_id = $1
       AND created_at >= $2 AND created_at < $3
       AND status = 'COMPLETED'`,
      [userId, monthDate, nextMonth],
    );

    return parseFloat(result[0]?.total || '0');
  }

  private async calculateLeaderRevenue(
    userId: string,
    month: string,
  ): Promise<number> {
    const monthDate = new Date(`${month}-01`);
    const nextMonth = new Date(monthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(total_amount::numeric), 0) as total
       FROM b2c_orders
       WHERE leader_id = $1
       AND created_at >= $2 AND created_at < $3
       AND status = 'COMPLETED'`,
      [userId, monthDate, nextMonth],
    );

    return parseFloat(result[0]?.total || '0');
  }

  private async calculateConsumerRevenue(
    userId: string,
    month: string,
  ): Promise<number> {
    const monthDate = new Date(`${month}-01`);
    const nextMonth = new Date(monthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const result = await this.dataSource.query(
      `SELECT COALESCE(SUM(total_amount::numeric), 0) as total
       FROM b2c_orders
       WHERE consumer_id = $1
       AND created_at >= $2 AND created_at < $3
       AND status = 'COMPLETED'`,
      [userId, monthDate, nextMonth],
    );

    return parseFloat(result[0]?.total || '0');
  }
}
