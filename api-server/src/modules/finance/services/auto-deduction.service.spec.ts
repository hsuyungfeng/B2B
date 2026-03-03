import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AutoDeductionService } from './auto-deduction.service';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import { PrepaidTransaction } from '../entities/prepaid-transaction.entity';
import { MonthlyPlatformFee } from '../entities/monthly-platform-fee.entity';
import { BalanceStatus } from '../entities/balance-status.enum';
import { MonthlyPlatformFeeStatus } from '../entities/fee-status.enum';
import { TransactionType } from '../entities/transaction-type.enum';
import { NotificationsService } from '../../../notifications/notifications.service';
import { NotificationType } from '../../../notifications/entities/notification-type.enum';

describe('AutoDeductionService', () => {
  let service: AutoDeductionService;
  let balanceRepository: Repository<PrepaidBalance>;
  let transactionRepository: Repository<PrepaidTransaction>;
  let feeRepository: Repository<MonthlyPlatformFee>;
  let notificationsService: NotificationsService;

  const mockBalanceRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockTransactionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockFeeRepository = {
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockNotificationsService = {
    createNotification: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutoDeductionService,
        {
          provide: getRepositoryToken(PrepaidBalance),
          useValue: mockBalanceRepository,
        },
        {
          provide: getRepositoryToken(PrepaidTransaction),
          useValue: mockTransactionRepository,
        },
        {
          provide: getRepositoryToken(MonthlyPlatformFee),
          useValue: mockFeeRepository,
        },
        {
          provide: NotificationsService,
          useValue: mockNotificationsService,
        },
      ],
    }).compile();

    service = module.get<AutoDeductionService>(AutoDeductionService);
    balanceRepository = module.get<Repository<PrepaidBalance>>(
      getRepositoryToken(PrepaidBalance),
    );
    transactionRepository = module.get<Repository<PrepaidTransaction>>(
      getRepositoryToken(PrepaidTransaction),
    );
    feeRepository = module.get<Repository<MonthlyPlatformFee>>(
      getRepositoryToken(MonthlyPlatformFee),
    );
    notificationsService =
      module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('deductPendingFees', () => {
    it('應該成功扣除待處理費用', async () => {
      const mockFees = [
        {
          id: 1,
          userId: 1,
          amount: 1000,
          status: MonthlyPlatformFeeStatus.PENDING,
          month: new Date('2024-01-01'),
          user: { id: 1, email: 'test@example.com' },
        },
      ];

      const mockBalance = {
        id: 1,
        userId: 1,
        currentBalance: 5000,
        status: BalanceStatus.ACTIVE,
      };

      mockFeeRepository.find.mockResolvedValue(mockFees);
      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);
      mockBalanceRepository.save.mockResolvedValue({
        ...mockBalance,
        currentBalance: 4000,
      });
      mockTransactionRepository.create.mockReturnValue({
        id: 1,
        balanceId: 1,
        amount: 1000,
        type: TransactionType.DEDUCTION,
        description: '平台費自動扣款',
      });
      mockTransactionRepository.save.mockResolvedValue({ id: 1 });
      mockFeeRepository.save.mockResolvedValue({
        ...mockFees[0],
        status: MonthlyPlatformFeeStatus.PAID,
      });

      const result = await service.deductPendingFees();

      expect(result.success).toBe(true);
      expect(result.totalFees).toBe(1);
      expect(result.successfulDeductions).toBe(1);
      expect(result.failedDeductions).toBe(0);
      expect(mockBalanceRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ currentBalance: 4000 }),
      );
      expect(mockFeeRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MonthlyPlatformFeeStatus.PAID }),
      );
    });

    it('應該處理餘額不足的情況', async () => {
      const mockFees = [
        {
          id: 1,
          userId: 1,
          amount: 1000,
          status: MonthlyPlatformFeeStatus.PENDING,
          month: new Date('2024-01-01'),
          user: { id: 1, email: 'test@example.com' },
        },
      ];

      const mockBalance = {
        id: 1,
        userId: 1,
        currentBalance: 500,
        status: BalanceStatus.ACTIVE,
      };

      mockFeeRepository.find.mockResolvedValue(mockFees);
      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);

      const result = await service.deductPendingFees();

      expect(result.success).toBe(true);
      expect(result.totalFees).toBe(1);
      expect(result.successfulDeductions).toBe(0);
      expect(result.failedDeductions).toBe(1);
      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          type: NotificationType.BALANCE_LOW,
        }),
      );
    });

    it('應該處理找不到餘額的情況', async () => {
      const mockFees = [
        {
          id: 1,
          userId: 1,
          amount: 1000,
          status: MonthlyPlatformFeeStatus.PENDING,
          month: new Date('2024-01-01'),
          user: { id: 1, email: 'test@example.com' },
        },
      ];

      mockFeeRepository.find.mockResolvedValue(mockFees);
      mockBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.deductPendingFees();

      expect(result.success).toBe(true);
      expect(result.totalFees).toBe(1);
      expect(result.successfulDeductions).toBe(0);
      expect(result.failedDeductions).toBe(1);
    });
  });

  describe('deductFeeForUser', () => {
    it('應該成功為單一用戶扣除費用', async () => {
      const userId = 1;
      const feeId = 1;
      const mockFee = {
        id: feeId,
        userId,
        amount: 1000,
        status: MonthlyPlatformFeeStatus.PENDING,
        month: new Date('2024-01-01'),
      };

      const mockBalance = {
        id: 1,
        userId,
        currentBalance: 5000,
        status: BalanceStatus.ACTIVE,
      };

      mockFeeRepository.findOne.mockResolvedValue(mockFee);
      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);
      mockBalanceRepository.save.mockResolvedValue({
        ...mockBalance,
        currentBalance: 4000,
      });
      mockTransactionRepository.create.mockReturnValue({
        id: 1,
        balanceId: 1,
        amount: 1000,
        type: TransactionType.DEDUCTION,
        description: '平台費自動扣款',
      });
      mockTransactionRepository.save.mockResolvedValue({ id: 1 });
      mockFeeRepository.save.mockResolvedValue({
        ...mockFee,
        status: MonthlyPlatformFeeStatus.PAID,
      });

      const result = await service.deductFeeForUser(userId, feeId);

      expect(result.success).toBe(true);
      expect(result.newBalance).toBe(4000);
      expect(result.deductedAmount).toBe(1000);
      expect(mockBalanceRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ currentBalance: 4000 }),
      );
      expect(mockFeeRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MonthlyPlatformFeeStatus.PAID }),
      );
    });

    it('應該處理費用已支付的情況', async () => {
      const userId = 1;
      const feeId = 1;
      const mockFee = {
        id: feeId,
        userId,
        amount: 1000,
        status: MonthlyPlatformFeeStatus.PAID,
        month: new Date('2024-01-01'),
      };

      mockFeeRepository.findOne.mockResolvedValue(mockFee);

      const result = await service.deductFeeForUser(userId, feeId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('費用已支付');
    });

    it('應該處理用戶不匹配的情況', async () => {
      const userId = 1;
      const feeId = 1;
      const mockFee = {
        id: feeId,
        userId: 2,
        amount: 1000,
        status: MonthlyPlatformFeeStatus.PENDING,
        month: new Date('2024-01-01'),
      };

      mockFeeRepository.findOne.mockResolvedValue(mockFee);

      const result = await service.deductFeeForUser(userId, feeId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('費用不屬於該用戶');
    });
  });
});
