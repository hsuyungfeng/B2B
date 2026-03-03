# 財務與收費系統（預繳餘額）實施計劃 - 第二部分

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 建立完整的預繳餘額財務系統，包括開通費用、月結平台費用、自動扣費、餘額監控等功能

**Architecture:** 基於 NestJS + TypeORM + PostgreSQL，建立財務模組，包含預繳餘額管理、費用計算、自動扣費排程、餘額監控等服務

**Tech Stack:** NestJS, TypeORM, PostgreSQL, Redis (排程), Bull (任務隊列), Jest (測試)

---

## 階段2：後端服務開發

### Task 2: 創建財務模組基礎結構

**Files:**
- Create: `api-server/src/modules/finance/finance.module.ts`
- Create: `api-server/src/modules/finance/services/balance.service.ts`
- Create: `api-server/src/modules/finance/services/fee-calculation.service.ts`
- Create: `api-server/src/modules/finance/services/revenue-calculation.service.ts`
- Create: `api-server/src/modules/finance/controllers/balance.controller.ts`
- Create: `api-server/src/modules/finance/controllers/fee.controller.ts`
- Create: `api-server/src/modules/finance/dtos/balance.dto.ts`
- Create: `api-server/src/modules/finance/dtos/fee.dto.ts`

**Step 1: 創建財務模組**

```typescript
// api-server/src/modules/finance/finance.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceService } from './services/balance.service';
import { FeeCalculationService } from './services/fee-calculation.service';
import { RevenueCalculationService } from './services/revenue-calculation.service';
import { BalanceController } from './controllers/balance.controller';
import { FeeController } from './controllers/fee.controller';
import { PrepaidBalance } from './entities/prepaid-balance.entity';
import { PrepaidTransaction } from './entities/prepaid-transaction.entity';
import { AccountActivationFee } from './entities/account-activation-fee.entity';
import { MonthlyPlatformFee } from './entities/monthly-platform-fee.entity';
import { IndividualRevenueDetail } from './entities/individual-revenue-detail.entity';
import { MonthlyRevenueSummary } from './entities/monthly-revenue-summary.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PrepaidBalance,
      PrepaidTransaction,
      AccountActivationFee,
      MonthlyPlatformFee,
      IndividualRevenueDetail,
      MonthlyRevenueSummary,
    ]),
  ],
  controllers: [BalanceController, FeeController],
  providers: [BalanceService, FeeCalculationService, RevenueCalculationService],
  exports: [BalanceService, FeeCalculationService, RevenueCalculationService],
})
export class FinanceModule {}
```

**Step 2: 註冊財務模組到主模組**

```typescript
// 修改 api-server/src/app.module.ts
import { FinanceModule } from './modules/finance/finance.module';

@Module({
  imports: [
    // ... 其他模組
    FinanceModule,
  ],
})
export class AppModule {}
```

**Step 3: 創建餘額服務**

```typescript
// api-server/src/modules/finance/services/balance.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PrepaidBalance } from '../entities/prepaid-balance.entity';
import { PrepaidTransaction } from '../entities/prepaid-transaction.entity';
import { CreateBalanceDto, TopupBalanceDto, DeductBalanceDto } from '../dtos/balance.dto';

@Injectable()
export class BalanceService {
  constructor(
    @InjectRepository(PrepaidBalance)
    private balanceRepository: Repository<PrepaidBalance>,
    @InjectRepository(PrepaidTransaction)
    private transactionRepository: Repository<PrepaidTransaction>,
  ) {}

  async getBalance(userId: string): Promise<PrepaidBalance> {
    const balance = await this.balanceRepository.findOne({ where: { userId } });
    
    if (!balance) {
      // 如果沒有餘額記錄，創建一個
      return this.createBalance(userId, 'consumer', 0);
    }
    
    return balance;
  }

  async createBalance(userId: string, userType: string, initialBalance: number = 0): Promise<PrepaidBalance> {
    const balance = this.balanceRepository.create({
      userId,
      userType,
      currentBalance: initialBalance,
      availableBalance: Math.max(0, initialBalance - 1000), // 扣除安全餘額
      safetyBalance: 1000,
      balanceStatus: initialBalance >= 2000 ? 'normal' : 'low',
    });

    return await this.balanceRepository.save(balance);
  }

  async topupBalance(userId: string, dto: TopupBalanceDto): Promise<PrepaidTransaction> {
    const balance = await this.getBalance(userId);
    
    // 創建交易記錄
    const transaction = this.transactionRepository.create({
      userId,
      transactionType: 'topup',
      amount: dto.amount,
      balanceBefore: balance.currentBalance,
      balanceAfter: balance.currentBalance + dto.amount,
      referenceType: dto.referenceType,
      referenceId: dto.referenceId,
      description: dto.description || '餘額補充',
      transactionDate: new Date(),
    });

    // 更新餘額
    balance.currentBalance += dto.amount;
    balance.availableBalance = Math.max(0, balance.currentBalance - balance.safetyBalance);
    balance.lastTopupAt = new Date();
    
    // 更新餘額狀態
    if (balance.currentBalance >= 2000) {
      balance.balanceStatus = 'normal';
    } else if (balance.currentBalance >= 1000) {
      balance.balanceStatus = 'low';
    } else {
      balance.balanceStatus = 'insufficient';
    }

    await this.balanceRepository.save(balance);
    return await this.transactionRepository.save(transaction);
  }

  async deductBalance(userId: string, dto: DeductBalanceDto): Promise<PrepaidTransaction> {
    const balance = await this.getBalance(userId);
    
    // 檢查餘額是否足夠
    if (balance.availableBalance < dto.amount) {
      throw new BadRequestException('可用餘額不足');
    }

    // 創建交易記錄
    const transaction = this.transactionRepository.create({
      userId,
      transactionType: 'deduction',
      amount: dto.amount,
      balanceBefore: balance.currentBalance,
      balanceAfter: balance.currentBalance - dto.amount,
      referenceType: dto.referenceType,
      referenceId: dto.referenceId,
      description: dto.description || '費用扣除',
      transactionDate: new Date(),
    });

    // 更新餘額
    balance.currentBalance -= dto.amount;
    balance.availableBalance = Math.max(0, balance.currentBalance - balance.safetyBalance);
    balance.lastDeductionAt = new Date();
    
    // 更新餘額狀態
    if (balance.currentBalance >= 2000) {
      balance.balanceStatus = 'normal';
    } else if (balance.currentBalance >= 1000) {
      balance.balanceStatus = 'low';
    } else {
      balance.balanceStatus = 'insufficient';
    }

    await this.balanceRepository.save(balance);
    return await this.transactionRepository.save(transaction);
  }

  async checkBalanceStatus(userId: string): Promise<{ status: string; currentBalance: number; availableBalance: number }> {
    const balance = await this.getBalance(userId);
    
    return {
      status: balance.balanceStatus,
      currentBalance: balance.currentBalance,
      availableBalance: balance.availableBalance,
    };
  }

  async getTransactionHistory(userId: string, limit: number = 50): Promise<PrepaidTransaction[]> {
    return await this.transactionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
```

**Step 4: 創建費用計算服務**

```typescript
// api-server/src/modules/finance/services/fee-calculation.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MonthlyPlatformFee } from '../entities/monthly-platform-fee.entity';
import { MonthlyRevenueSummary } from '../entities/monthly-revenue-summary.entity';

@Injectable()
export class FeeCalculationService {
  constructor(
    @InjectRepository(MonthlyPlatformFee)
    private feeRepository: Repository<MonthlyPlatformFee>,
    @InjectRepository(MonthlyRevenueSummary)
    private revenueRepository: Repository<MonthlyRevenueSummary>,
  ) {}

  async calculateMonthlyFee(userId: string, period: string): Promise<MonthlyPlatformFee> {
    // 取得營業額彙總
    const revenue = await this.revenueRepository.findOne({
      where: { userId, period },
    });

    if (!revenue) {
      throw new Error(`找不到 ${period} 的營業額記錄`);
    }

    // 計算費用
    const calculatedFee = this.calculateFeeAmount(revenue.netRevenue, revenue.exemptThreshold);
    const exempted = revenue.netRevenue <= revenue.exemptThreshold;
    const finalFee = exempted ? 0 : calculatedFee;

    // 創建或更新費用記錄
    let fee = await this.feeRepository.findOne({
      where: { userId, period },
    });

    if (!fee) {
      fee = this.feeRepository.create({
        userId,
        userType: revenue.userType,
        period,
        monthlyRevenue: revenue.netRevenue,
        feeRate: 0.0035, // 預設 0.35%
        calculatedFee,
        exempted,
        finalFee,
        dueDate: this.calculateDueDate(period),
      });
    } else {
      fee.monthlyRevenue = revenue.netRevenue;
      fee.calculatedFee = calculatedFee;
      fee.exempted = exempted;
      fee.finalFee = finalFee;
    }

    return await this.feeRepository.save(fee);
  }

  private calculateFeeAmount(netRevenue: number, exemptThreshold: number): number {
    if (netRevenue <= exemptThreshold) {
      return 0;
    }
    
    const taxableRevenue = netRevenue - exemptThreshold;
    const fee = taxableRevenue * 0.0035; // 0.35%
    
    // 四捨五入到整數
    return Math.round(fee);
  }

  private calculateDueDate(period: string): Date {
    // 次月5日為繳費期限
    const [year, month] = period.split('-').map(Number);
    const dueDate = new Date(year, month, 5); // 次月5日
    return dueDate;
  }

  async getMonthlyFee(userId: string, period: string): Promise<MonthlyPlatformFee> {
    const fee = await this.feeRepository.findOne({
      where: { userId, period },
    });

    if (!fee) {
      throw new Error(`找不到 ${period} 的費用記錄`);
    }

    return fee;
  }

  async listUserFees(userId: string, limit: number = 12): Promise<MonthlyPlatformFee[]> {
    return await this.feeRepository.find({
      where: { userId },
      order: { period: 'DESC' },
      take: limit,
    });
  }

  async updateFeeRate(userId: string, period: string, newRate: number): Promise<MonthlyPlatformFee> {
    const fee = await this.getMonthlyFee(userId, period);
    
    if (newRate < 0.0035 || newRate > 0.0070) {
      throw new Error('費率必須在 0.35% ~ 0.70% 之間');
    }

    fee.feeRate = newRate;
    fee.calculatedFee = this.calculateFeeAmount(fee.monthlyRevenue, 1000);
    fee.finalFee = fee.exempted ? 0 : fee.calculatedFee;

    return await this.feeRepository.save(fee);
  }
}
```

**Step 5: 創建營業額計算服務**

```typescript
// api-server/src/modules/finance/services/revenue-calculation.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IndividualRevenueDetail } from '../entities/individual-revenue-detail.entity';
import { MonthlyRevenueSummary } from '../entities/monthly-revenue-summary.entity';

@Injectable()
export class RevenueCalculationService {
  constructor(
    @InjectRepository(IndividualRevenueDetail)
    private detailRepository: Repository<IndividualRevenueDetail>,
    @InjectRepository(MonthlyRevenueSummary)
    private summaryRepository: Repository<MonthlyRevenueSummary>,
  ) {}

  async addOrderRevenue(
    userId: string,
    userType: string,
    period: string,
    orderType: string,
    orderId: string,
    orderAmount: number,
    orderQuantity: number,
    revenueShareRate: number = 1.0,
  ): Promise<IndividualRevenueDetail> {
    const calculatedRevenue = orderAmount * revenueShareRate;

    const detail = this.detailRepository.create({
      userId,
      userType,
      period,
      orderType,
      orderId,
      orderAmount,
      orderQuantity,
      revenueShareRate,
      calculatedRevenue,
    });

    // 更新月營業額彙總
    await this.updateMonthlySummary(userId, userType, period, orderType, orderAmount, calculatedRevenue);

    return await this.detailRepository.save(detail);
  }

  async addRefund(
    userId: string,
    period: string,
    orderId: string,
    refundAmount: number,
  ): Promise<IndividualRevenueDetail> {
    // 找到原始訂單記錄
    const originalDetail = await this.detailRepository.findOne({
      where: { userId, period, orderId, isRefunded: false },
    });

    if (!originalDetail) {
      throw new Error('找不到原始訂單記錄');
    }

    // 更新原始記錄為已退款
    originalDetail.isRefunded = true;
    originalDetail.refundAmount = refundAmount;
    await this.detailRepository.save(originalDetail);

    // 更新月營業額彙總（扣除退款）
    await this.updateMonthlySummaryForRefund(userId, period, refundAmount);

    return originalDetail;
  }

  private async updateMonthlySummary(
    userId: string,
    userType: string,
    period: string,
    orderType: string,
    orderAmount: number,
    calculatedRevenue: number,
  ): Promise<void> {
    let summary = await this.summaryRepository.findOne({
      where: { userId, period },
    });

    if (!summary) {
      summary = this.summaryRepository.create({
        userId,
        userType,
        period,
        totalGrossRevenue: orderAmount,
        netRevenue: calculatedRevenue,
        taxableRevenue: Math.max(0, calculatedRevenue - 1000),
      });
    } else {
      summary.totalGrossRevenue += orderAmount;
      summary.netRevenue += calculatedRevenue;
      summary.taxableRevenue = Math.max(0, summary.netRevenue - summary.exemptThreshold);
    }

    // 更新訂單計數
    if (orderType === 'b2b') {
      summary.b2bOrderCount += 1;
    } else {
      summary.b2cOrderCount += 1;
    }
    summary.totalOrderCount += 1;

    summary.calculatedAt = new Date();
    await this.summaryRepository.save(summary);
  }

  private async updateMonthlySummaryForRefund(
    userId: string,
    period: string,
    refundAmount: number,
  ): Promise<void> {
    const summary = await this.summaryRepository.findOne({
      where: { userId, period },
    });

    if (summary) {
      summary.totalRefunds += refundAmount;
      summary.netRevenue -= refundAmount;
      summary.taxableRevenue = Math.max(0, summary.netRevenue - summary.exemptThreshold);
      summary.calculatedAt = new Date();
      await this.summaryRepository.save(summary);
    }
  }

  async calculateMonthlyRevenue(userId: string, period: string): Promise<MonthlyRevenueSummary> {
    // 重新計算該月的所有訂單
    const details = await this.detailRepository.find({
      where: { userId, period },
    });

    let totalGrossRevenue = 0;
    let totalRefunds = 0;
    let b2bOrderCount = 0;
    let b2cOrderCount = 0;

    for (const detail of details) {
      if (detail.isRefunded) {
        totalRefunds += detail.refundAmount;
      } else {
        totalGrossRevenue += detail.orderAmount;
      }

      if (detail.orderType === 'b2b') {
        b2bOrderCount += 1;
      } else {
        b2cOrderCount += 1;
      }
    }

    const netRevenue = totalGrossRevenue - totalRefunds;
    const taxableRevenue = Math.max(0, netRevenue - 1000);

    let summary = await this.summaryRepository.findOne({
      where: { userId, period },
    });

    if (!summary) {
      // 應該不會發生，但以防萬一
      const userType = details.length > 0 ? details[0].userType : 'consumer';
      summary = this.summaryRepository.create({
        userId,
        userType,
        period,
        totalGrossRevenue,
        totalRefunds,
        netRevenue,
        taxableRevenue,
        b2bOrderCount,
        b2cOrderCount,
        totalOrderCount: b2bOrderCount + b2cOrderCount,
      });
    } else {
      summary.totalGrossRevenue = totalGrossRevenue;
      summary.totalRefunds = totalRefunds;
      summary.netRevenue = netRevenue;
      summary.taxableRevenue = taxableRevenue;
      summary.b2bOrderCount = b2bOrderCount;
      summary.b2cOrderCount = b2cOrderCount;
      summary.totalOrderCount = b2bOrderCount + b2cOrderCount;
    }

    summary.calculatedAt = new Date();
    return await this.summaryRepository.save(summary);
  }

  async getMonthlyRevenue(userId: string, period: string): Promise<MonthlyRevenueSummary> {
    const summary = await this.summaryRepository.findOne({
      where: { userId, period },
    });

    if (!summary) {
      // 如果沒有記錄，創建一個空的
      return this.summaryRepository.create({
        userId,
        userType: 'consumer', // 預設值，實際使用時應該傳入正確的 userType
        period,
        totalGrossRevenue: 0,
        totalRefunds: 0,
        netRevenue: 0,
        taxableRevenue: 0,
        b2bOrderCount: 0,
        b2cOrderCount: 0,
        totalOrderCount: 0,
        calculatedAt: new Date(),
      });
    }

    return summary;
  }

  async listUserRevenues(userId: string, limit: number = 12): Promise<MonthlyRevenueSummary[]> {
    return await this.summaryRepository.find({
      where: { userId },
      order: { period: 'DESC' },
      take: limit,
    });
  }
}
```

**Step 6: 創建 DTOs**

```typescript
// api-server/src/modules/finance/dtos/balance.dto.ts
import { IsString, IsNumber, IsPositive, IsOptional, IsEnum } from 'class-validator';

export class CreateBalanceDto {
  @IsString()
  userId: string;

  @IsString()
  userType: string;

  @IsNumber()
  @IsPositive()
  initialBalance: number;
}

export class TopupBalanceDto {
  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  @IsOptional()
  referenceType?: string;

  @IsString()
  @IsOptional()
  referenceId?: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class DeductBalanceDto {
  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  referenceType: string;

  @IsString()
  referenceId: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class CheckBalanceDto {
  @IsString()
  userId: string;
}
```

```typescript
// api-server/src/modules/finance/dtos/fee.dto.ts
import { IsString, IsNumber, IsPositive, Min, Max, IsOptional } from 'class-validator';

export class CalculateFeeDto {
  @IsString()
  userId: string;

  @IsString()
  period: string;
}

export class UpdateFeeRateDto {
  @IsNumber()
  @Min(0.0035)
  @Max(0.0070)
  feeRate: number;
}

export class AddOrderRevenueDto {
  @IsString()
  userId: string;

  @IsString()
  userType: string;

  @IsString()
  period: string;

  @IsString()
  orderType: string;

  @IsString()
  orderId: string;

  @IsNumber()
  @IsPositive()
  orderAmount: number;

  @IsNumber()
  @IsPositive()
  orderQuantity: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  revenueShareRate?: number;
}

export class AddRefundDto {
  @IsString()
  userId: string;

  @IsString()
  period: string;

  @IsString()
  orderId: string;

  @IsNumber()
  @IsPositive()
  refundAmount: number;
}
```

**Step 7: 創建控制器**

```typescript
// api-server/src/modules/finance/controllers/balance.controller.ts
import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { BalanceService } from '../services/balance.service';
import { CreateBalanceDto, TopupBalanceDto, DeductBalanceDto, CheckBalanceDto } from '../dtos/balance.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

@Controller('finance/balance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get(':userId')
  @Roles('supplier', 'leader', 'consumer', 'super_admin')
  async getBalance(@Param('userId') userId: string) {
    return await this.balanceService.getBalance(userId);
  }

  @Post('create')
  @Roles('super_admin')
  async createBalance(@Body() dto: CreateBalanceDto) {
    return await this.balanceService.createBalance(dto.userId, dto.userType, dto.initialBalance);
  }

  @Post('topup')
  @Roles('supplier', 'leader', 'super_admin')
  async topupBalance(@Body() dto: TopupBalanceDto) {
    // 實際使用時應該從 JWT token 取得 userId
    const userId = 'temp-user-id'; // 暫時值
    return await this.balanceService.topupBalance(userId, dto);
  }

  @Post('deduct')
  @Roles('system', 'super_admin')
  async deductBalance(@Body() dto: DeductBalanceDto) {
    // 系統自動扣費使用
    return await this.balanceService.deductBalance(dto.referenceId, dto);
  }

  @Get('status/:userId')
  @Roles('supplier', 'leader', 'consumer', 'super_admin')
  async checkBalanceStatus(@Param('userId') userId: string) {
    return await this.balanceService.checkBalanceStatus(userId);
  }

  @Get('transactions/:userId')
  @Roles('supplier', 'leader', 'consumer', 'super_admin')
  async getTransactionHistory(@Param('userId') userId: string) {
    return await this.balanceService.getTransactionHistory(userId);
  }
}
```

```typescript
// api-server/src/modules/finance/controllers/fee.controller.ts
import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { FeeCalculationService } from '../services/fee-calculation.service';
import { RevenueCalculationService } from '../services/revenue-calculation.service';
import { CalculateFeeDto, UpdateFeeRateDto, AddOrderRevenueDto, AddRefundDto } from '../dtos/fee.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../auth/guards/roles.guard';
import { Roles } from '../../../auth/decorators/roles.decorator';

@Controller('finance/fees')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FeeController {
  constructor(
    private readonly feeService: FeeCalculationService,
    private readonly revenueService: RevenueCalculationService,
  ) {}

  @Post('calculate')
  @Roles('system', 'super_admin')
  async calculateMonthlyFee(@Body() dto: CalculateFeeDto) {
    return await this.feeService.calculateMonthlyFee(dto.userId, dto.period);
  }

  @Get(':userId/:period')
  @Roles('supplier', 'leader', 'super_admin')
  async getMonthlyFee(@Param('userId') userId: string, @Param('period') period: string) {
    return await this.feeService.getMonthlyFee(userId, period);
  }

  @Get('list/:userId')
  @Roles('supplier', 'leader', 'super_admin')
  async listUserFees(@Param('userId') userId: string) {
    return await this.feeService.listUserFees(userId);
  }

  @Post('rate/update')
  @Roles('super_admin')
  async updateFeeRate(@Body() dto: UpdateFeeRateDto & { userId: string; period: string }) {
    return await this.feeService.updateFeeRate(dto.userId, dto.period, dto.feeRate);
  }

  @Post('revenue/add')
  @Roles('system')
  async addOrderRevenue(@Body() dto: AddOrderRevenueDto) {
    return await this.revenueService.addOrderRevenue(
      dto.userId,
      dto.userType,
      dto.period,
      dto.orderType,
      dto.orderId,
      dto.orderAmount,
      dto.orderQuantity,
      dto.revenueShareRate,
    );
  }

  @Post('revenue/refund')
  @Roles('system')
  async addRefund(@Body() dto: AddRefundDto) {
    return await this.revenueService.addRefund(dto.userId, dto.period, dto.orderId, dto.refundAmount);
  }

  @Get('revenue/:userId/:period')
  @Roles('supplier', 'leader', 'super_admin')
  async getMonthlyRevenue(@Param('userId') userId: string, @Param('period') period: string) {
    return await this.revenueService.getMonthlyRevenue(userId, period);
  }

  @Get('revenue/list/:userId')
  @Roles('supplier', 'leader', 'super_admin')
  async listUserRevenues(@Param('userId') userId: string) {
    return await this.revenueService.listUserRevenues(userId);
  }
}
```

**Step 8: 測試財務服務**

```bash
cd /home/amd/DevSoft/B2BC/api-server
npm run test:watch -- modules/finance
```

**Step 9: 提交後端服務**

```bash
git add api-server/src/modules/finance/
git commit -m "feat: 建立財務系統後端服務"
```

---

**Plan complete and saved to `docs/plans/2026-03-01-financial-system-implementation-part2.md`. Two execution options:**

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

**Which approach?**