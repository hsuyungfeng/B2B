import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BalanceMonitorService } from './balance-monitor.service';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import { BalanceStatus } from '../entities/balance-status.enum';
import { NotificationsService } from '../../../notifications/notifications.service';
import { NotificationType } from '../../../notifications/entities/notification-type.enum';

describe('BalanceMonitorService', () => {
  let service: BalanceMonitorService;
  let balanceRepository: Repository<PrepaidBalance>;
  let notificationsService: NotificationsService;

  const mockBalanceRepository = {
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockNotificationsService = {
    createNotification: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BalanceMonitorService,
        {
          provide: getRepositoryToken(PrepaidBalance),
          useValue: mockBalanceRepository,
        },
        {
          provide: NotificationsService,
          useValue: mockNotificationsService,
        },
      ],
    }).compile();

    service = module.get<BalanceMonitorService>(BalanceMonitorService);
    balanceRepository = module.get<Repository<PrepaidBalance>>(
      getRepositoryToken(PrepaidBalance),
    );
    notificationsService =
      module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkLowBalances', () => {
    it('應該檢測低餘額並發送通知', async () => {
      const mockBalances = [
        {
          id: 1,
          userId: 1,
          currentBalance: 500,
          status: BalanceStatus.ACTIVE,
          user: { id: 1, email: 'test1@example.com' },
        },
        {
          id: 2,
          userId: 2,
          currentBalance: 800,
          status: BalanceStatus.ACTIVE,
          user: { id: 2, email: 'test2@example.com' },
        },
        {
          id: 3,
          userId: 3,
          currentBalance: 1500,
          status: BalanceStatus.ACTIVE,
          user: { id: 3, email: 'test3@example.com' },
        },
      ];

      mockBalanceRepository.find.mockResolvedValue(mockBalances);

      const result = await service.checkLowBalances();

      expect(result.totalChecked).toBe(3);
      expect(result.lowBalances).toBe(2);
      expect(result.notificationsSent).toBe(2);
      expect(mockNotificationsService.createNotification).toHaveBeenCalledTimes(
        2,
      );
      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          type: NotificationType.BALANCE_LOW,
        }),
      );
      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 2,
          type: NotificationType.BALANCE_LOW,
        }),
      );
    });

    it('應該處理非活躍狀態的餘額', async () => {
      const mockBalances = [
        {
          id: 1,
          userId: 1,
          currentBalance: 500,
          status: BalanceStatus.SUSPENDED,
          user: { id: 1, email: 'test1@example.com' },
        },
        {
          id: 2,
          userId: 2,
          currentBalance: 800,
          status: BalanceStatus.ACTIVE,
          user: { id: 2, email: 'test2@example.com' },
        },
      ];

      mockBalanceRepository.find.mockResolvedValue(mockBalances);

      const result = await service.checkLowBalances();

      expect(result.totalChecked).toBe(2);
      expect(result.lowBalances).toBe(1);
      expect(result.notificationsSent).toBe(1);
    });

    it('應該處理空餘額列表', async () => {
      mockBalanceRepository.find.mockResolvedValue([]);

      const result = await service.checkLowBalances();

      expect(result.totalChecked).toBe(0);
      expect(result.lowBalances).toBe(0);
      expect(result.notificationsSent).toBe(0);
    });
  });

  describe('checkBalanceForUser', () => {
    it('應該為低餘額用戶發送通知', async () => {
      const userId = 1;
      const mockBalance = {
        id: 1,
        userId,
        currentBalance: 500,
        status: BalanceStatus.ACTIVE,
        user: { id: 1, email: 'test@example.com' },
      };

      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);

      const result = await service.checkBalanceForUser(userId);

      expect(result.isLow).toBe(true);
      expect(result.balance).toBe(500);
      expect(result.threshold).toBe(1000);
      expect(result.notificationSent).toBe(true);
      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          type: NotificationType.BALANCE_LOW,
        }),
      );
    });

    it('應該為正常餘額用戶不發送通知', async () => {
      const userId = 1;
      const mockBalance = {
        id: 1,
        userId,
        currentBalance: 1500,
        status: BalanceStatus.ACTIVE,
        user: { id: 1, email: 'test@example.com' },
      };

      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);

      const result = await service.checkBalanceForUser(userId);

      expect(result.isLow).toBe(false);
      expect(result.balance).toBe(1500);
      expect(result.threshold).toBe(1000);
      expect(result.notificationSent).toBe(false);
      expect(
        mockNotificationsService.createNotification,
      ).not.toHaveBeenCalled();
    });

    it('應該處理找不到餘額的情況', async () => {
      const userId = 1;
      mockBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.checkBalanceForUser(userId);

      expect(result.isLow).toBe(false);
      expect(result.balance).toBe(0);
      expect(result.threshold).toBe(1000);
      expect(result.notificationSent).toBe(false);
      expect(result.error).toBe('找不到用戶餘額');
    });

    it('應該處理非活躍狀態的餘額', async () => {
      const userId = 1;
      const mockBalance = {
        id: 1,
        userId,
        currentBalance: 500,
        status: BalanceStatus.SUSPENDED,
        user: { id: 1, email: 'test@example.com' },
      };

      mockBalanceRepository.findOne.mockResolvedValue(mockBalance);

      const result = await service.checkBalanceForUser(userId);

      expect(result.isLow).toBe(false);
      expect(result.balance).toBe(500);
      expect(result.threshold).toBe(1000);
      expect(result.notificationSent).toBe(false);
      expect(result.error).toBe('餘額狀態非活躍');
    });
  });

  describe('getLowBalanceUsers', () => {
    it('應該返回低餘額用戶列表', async () => {
      const mockBalances = [
        {
          id: 1,
          userId: 1,
          currentBalance: 500,
          status: BalanceStatus.ACTIVE,
          user: { id: 1, email: 'test1@example.com', name: 'User 1' },
        },
        {
          id: 2,
          userId: 2,
          currentBalance: 800,
          status: BalanceStatus.ACTIVE,
          user: { id: 2, email: 'test2@example.com', name: 'User 2' },
        },
        {
          id: 3,
          userId: 3,
          currentBalance: 1500,
          status: BalanceStatus.ACTIVE,
          user: { id: 3, email: 'test3@example.com', name: 'User 3' },
        },
      ];

      mockBalanceRepository.find.mockResolvedValue(mockBalances);

      const result = await service.getLowBalanceUsers();

      expect(result.length).toBe(2);
      expect(result[0].userId).toBe(1);
      expect(result[0].balance).toBe(500);
      expect(result[1].userId).toBe(2);
      expect(result[1].balance).toBe(800);
    });

    it('應該返回空列表當沒有低餘額用戶時', async () => {
      const mockBalances = [
        {
          id: 1,
          userId: 1,
          currentBalance: 1500,
          status: BalanceStatus.ACTIVE,
          user: { id: 1, email: 'test1@example.com', name: 'User 1' },
        },
        {
          id: 2,
          userId: 2,
          currentBalance: 2000,
          status: BalanceStatus.ACTIVE,
          user: { id: 2, email: 'test2@example.com', name: 'User 2' },
        },
      ];

      mockBalanceRepository.find.mockResolvedValue(mockBalances);

      const result = await service.getLowBalanceUsers();

      expect(result.length).toBe(0);
    });
  });
});
