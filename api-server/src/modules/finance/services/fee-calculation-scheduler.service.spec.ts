import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeeCalculationScheduler } from './fee-calculation-scheduler.service';
import { MonthlyRevenueSummary } from '../entities/monthly-revenue-summary.entity';
import { IndividualRevenueDetail } from '../entities/individual-revenue-detail.entity';
import { MonthlyPlatformFee } from '../entities/monthly-platform-fee.entity';
import { UserRole } from '../../users/entities/user-role.enum';
import { MonthlyPlatformFeeStatus } from '../entities/fee-status.enum';
import { MONTHLY_PLATFORM_FEE } from '../constants/finance.constants';

describe('FeeCalculationScheduler', () => {
  let service: FeeCalculationScheduler;
  let revenueSummaryRepository: Repository<MonthlyRevenueSummary>;
  let revenueDetailRepository: Repository<IndividualRevenueDetail>;
  let monthlyFeeRepository: Repository<MonthlyPlatformFee>;

  const mockRevenueSummaryRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRevenueDetailRepository = {
    find: jest.fn(),
    count: jest.fn(),
  };

  const mockMonthlyFeeRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeeCalculationScheduler,
        {
          provide: getRepositoryToken(MonthlyRevenueSummary),
          useValue: mockRevenueSummaryRepository,
        },
        {
          provide: getRepositoryToken(IndividualRevenueDetail),
          useValue: mockRevenueDetailRepository,
        },
        {
          provide: getRepositoryToken(MonthlyPlatformFee),
          useValue: mockMonthlyFeeRepository,
        },
      ],
    }).compile();

    service = module.get<FeeCalculationScheduler>(FeeCalculationScheduler);
    revenueSummaryRepository = module.get<Repository<MonthlyRevenueSummary>>(
      getRepositoryToken(MonthlyRevenueSummary),
    );
    revenueDetailRepository = module.get<Repository<IndividualRevenueDetail>>(
      getRepositoryToken(IndividualRevenueDetail),
    );
    monthlyFeeRepository = module.get<Repository<MonthlyPlatformFee>>(
      getRepositoryToken(MonthlyPlatformFee),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateMonthlyRevenue', () => {
    it('應該成功計算月營業額', async () => {
      const month = new Date('2024-01-01');
      const mockRevenueDetails = [
        {
          id: 1,
          userId: 1,
          userType: UserRole.LEADER,
          revenueAmount: 50000,
          revenueDate: month,
        },
        {
          id: 2,
          userId: 2,
          userType: UserRole.SUPPLIER,
          revenueAmount: 100000,
          revenueDate: month,
        },
        {
          id: 3,
          userId: 3,
          userType: UserRole.CONSUMER,
          revenueAmount: 20000,
          revenueDate: month,
        },
      ];

      mockRevenueDetailRepository.find.mockResolvedValue(mockRevenueDetails);
      mockRevenueSummaryRepository.findOne.mockResolvedValue(null);
      mockRevenueSummaryRepository.create.mockReturnValue({
        id: 1,
        month,
        totalRevenue: 150000,
        leaderRevenue: 50000,
        supplierRevenue: 100000,
        consumerRevenue: 20000,
        totalUsers: 3,
      });
      mockRevenueSummaryRepository.save.mockResolvedValue({ id: 1 });

      const result = await service.calculateMonthlyRevenue(month);

      expect(result.success).toBe(true);
      expect(result.month).toBe(month.toISOString().slice(0, 7));
      expect(result.totalRevenue).toBe(150000);
      expect(result.leaderRevenue).toBe(50000);
      expect(result.supplierRevenue).toBe(100000);
      expect(result.consumerRevenue).toBe(20000);
      expect(result.totalUsers).toBe(3);
      expect(mockRevenueSummaryRepository.save).toHaveBeenCalled();
    });

    it('應該跳過已計算的月份', async () => {
      const month = new Date('2024-01-01');
      const existingSummary = {
        id: 1,
        month,
        totalRevenue: 150000,
        leaderRevenue: 50000,
        supplierRevenue: 100000,
        consumerRevenue: 20000,
        totalUsers: 3,
      };

      mockRevenueSummaryRepository.findOne.mockResolvedValue(existingSummary);

      const result = await service.calculateMonthlyRevenue(month);

      expect(result.success).toBe(true);
      expect(result.skipped).toBe(true);
      expect(mockRevenueDetailRepository.find).not.toHaveBeenCalled();
      expect(mockRevenueSummaryRepository.save).not.toHaveBeenCalled();
    });

    it('應該處理空營業額數據', async () => {
      const month = new Date('2024-01-01');

      mockRevenueDetailRepository.find.mockResolvedValue([]);
      mockRevenueSummaryRepository.findOne.mockResolvedValue(null);
      mockRevenueSummaryRepository.create.mockReturnValue({
        id: 1,
        month,
        totalRevenue: 0,
        leaderRevenue: 0,
        supplierRevenue: 0,
        consumerRevenue: 0,
        totalUsers: 0,
      });
      mockRevenueSummaryRepository.save.mockResolvedValue({ id: 1 });

      const result = await service.calculateMonthlyRevenue(month);

      expect(result.success).toBe(true);
      expect(result.totalRevenue).toBe(0);
      expect(result.totalUsers).toBe(0);
    });
  });

  describe('calculateMonthlyFees', () => {
    it('應該成功計算月平台費', async () => {
      const month = new Date('2024-01-01');
      const mockRevenueDetails = [
        {
          id: 1,
          userId: 1,
          userType: UserRole.LEADER,
          revenueAmount: 50000,
          revenueDate: month,
          user: { id: 1, email: 'leader@example.com' },
        },
        {
          id: 2,
          userId: 2,
          userType: UserRole.SUPPLIER,
          revenueAmount: 100000,
          revenueDate: month,
          user: { id: 2, email: 'supplier@example.com' },
        },
        {
          id: 3,
          userId: 3,
          userType: UserRole.CONSUMER,
          revenueAmount: 20000,
          revenueDate: month,
          user: { id: 3, email: 'consumer@example.com' },
        },
      ];

      mockRevenueDetailRepository.find.mockResolvedValue(mockRevenueDetails);
      mockMonthlyFeeRepository.findOne.mockResolvedValue(null);
      mockMonthlyFeeRepository.create.mockImplementation((data) => ({
        id: data.userId,
        ...data,
      }));
      mockMonthlyFeeRepository.save.mockResolvedValue({ id: 1 });

      const result = await service.calculateMonthlyFees(month);

      expect(result.success).toBe(true);
      expect(result.month).toBe(month.toISOString().slice(0, 7));
      expect(result.feesCreated).toBe(2);
      expect(result.feesSkipped).toBe(0);
      expect(mockMonthlyFeeRepository.save).toHaveBeenCalledTimes(2);
    });

    it('應該跳過營業額低於免收費門檻的用戶', async () => {
      const month = new Date('2024-01-01');
      const mockRevenueDetails = [
        {
          id: 1,
          userId: 1,
          userType: UserRole.LEADER,
          revenueAmount: 800,
          revenueDate: month,
          user: { id: 1, email: 'leader@example.com' },
        },
        {
          id: 2,
          userId: 2,
          userType: UserRole.SUPPLIER,
          revenueAmount: 1200,
          revenueDate: month,
          user: { id: 2, email: 'supplier@example.com' },
        },
      ];

      mockRevenueDetailRepository.find.mockResolvedValue(mockRevenueDetails);
      mockMonthlyFeeRepository.findOne.mockResolvedValue(null);

      const result = await service.calculateMonthlyFees(month);

      expect(result.success).toBe(true);
      expect(result.feesCreated).toBe(1);
      expect(result.feesSkipped).toBe(1);
    });

    it('應該跳過已計算費用的用戶', async () => {
      const month = new Date('2024-01-01');
      const mockRevenueDetails = [
        {
          id: 1,
          userId: 1,
          userType: UserRole.LEADER,
          revenueAmount: 50000,
          revenueDate: month,
          user: { id: 1, email: 'leader@example.com' },
        },
      ];

      const existingFee = {
        id: 1,
        userId: 1,
        month,
        amount: 175,
        status: MonthlyPlatformFeeStatus.PENDING,
      };

      mockRevenueDetailRepository.find.mockResolvedValue(mockRevenueDetails);
      mockMonthlyFeeRepository.findOne.mockResolvedValue(existingFee);

      const result = await service.calculateMonthlyFees(month);

      expect(result.success).toBe(true);
      expect(result.feesCreated).toBe(0);
      expect(result.feesSkipped).toBe(1);
      expect(mockMonthlyFeeRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('runMonthlyCalculation', () => {
    it('應該成功運行月計算流程', async () => {
      const month = new Date('2024-01-01');

      jest.spyOn(service, 'calculateMonthlyRevenue').mockResolvedValue({
        success: true,
        month: '2024-01',
        totalRevenue: 150000,
        leaderRevenue: 50000,
        supplierRevenue: 100000,
        consumerRevenue: 20000,
        totalUsers: 3,
      });

      jest.spyOn(service, 'calculateMonthlyFees').mockResolvedValue({
        success: true,
        month: '2024-01',
        feesCreated: 2,
        feesSkipped: 1,
      });

      const result = await service.runMonthlyCalculation(month);

      expect(result.success).toBe(true);
      expect(result.revenueCalculation.success).toBe(true);
      expect(result.feeCalculation.success).toBe(true);
      expect(service.calculateMonthlyRevenue).toHaveBeenCalledWith(month);
      expect(service.calculateMonthlyFees).toHaveBeenCalledWith(month);
    });

    it('應該處理營業額計算失敗', async () => {
      const month = new Date('2024-01-01');

      jest.spyOn(service, 'calculateMonthlyRevenue').mockResolvedValue({
        success: false,
        error: '計算失敗',
      });

      const result = await service.runMonthlyCalculation(month);

      expect(result.success).toBe(false);
      expect(result.error).toBe('營業額計算失敗');
      expect(service.calculateMonthlyFees).not.toHaveBeenCalled();
    });
  });

  describe('getCalculationStatus', () => {
    it('應該返回計算狀態', async () => {
      const monthDate = new Date('2024-01-01');
      const existingSummary = {
        id: 1,
        month: monthDate,
        totalRevenue: 150000,
      };

      const mockFees = [
        { id: 1, status: MonthlyPlatformFeeStatus.PENDING },
        { id: 2, status: MonthlyPlatformFeeStatus.PAID },
      ];

      mockRevenueSummaryRepository.findOne.mockResolvedValue(existingSummary);
      mockMonthlyFeeRepository.find.mockResolvedValue(mockFees);
      mockRevenueDetailRepository.count.mockResolvedValue(3);

      const result = await service.getCalculationStatus(monthDate);

      expect(result.revenueCalculated).toBe(true);
      expect(result.feesCalculated).toBe(true);
      expect(result.totalUsers).toBe(3);
      expect(result.feesPending).toBe(1);
      expect(result.feesPaid).toBe(1);
    });

    it('應該處理未計算的月份', async () => {
      const monthDate = new Date('2024-01-01');

      mockRevenueSummaryRepository.findOne.mockResolvedValue(null);
      mockMonthlyFeeRepository.find.mockResolvedValue([]);
      mockRevenueDetailRepository.count.mockResolvedValue(0);

      const result = await service.getCalculationStatus(monthDate);

      expect(result.revenueCalculated).toBe(false);
      expect(result.feesCalculated).toBe(false);
      expect(result.totalUsers).toBe(0);
      expect(result.feesPending).toBe(0);
      expect(result.feesPaid).toBe(0);
    });
  });

  describe('calculateFeeAmount', () => {
    it('應該正確計算平台費', () => {
      const revenueAmount = 100000;
      const expectedFee = revenueAmount * MONTHLY_PLATFORM_FEE.DEFAULT_RATE;

      const result = service['calculateFeeAmount'](revenueAmount);

      expect(result).toBe(expectedFee);
    });

    it('應該處理零營業額', () => {
      const revenueAmount = 0;
      const result = service['calculateFeeAmount'](revenueAmount);
      expect(result).toBe(0);
    });

    it('應該處理負營業額', () => {
      const revenueAmount = -1000;
      const result = service['calculateFeeAmount'](revenueAmount);
      expect(result).toBe(0);
    });
  });
});
