import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { BalanceService } from './services/balance.service';
import { FeeCalculationService } from './services/fee-calculation.service';
import { RevenueCalculationService } from './services/revenue-calculation.service';
import { AutoDeductionService } from './services/auto-deduction.service';
import { BalanceMonitorService } from './services/balance-monitor.service';
import { FeeCalculationScheduler } from './services/fee-calculation-scheduler.service';
import { BalanceController } from './controllers/balance.controller';
import { FeeController } from './controllers/fee.controller';
import { PrepaidBalance } from './entities/prepaid-balance.entity';
import { PrepaidTransaction } from './entities/prepaid-transaction.entity';
import { MonthlyPlatformFee } from './entities/monthly-platform-fee.entity';
import { AccountActivationFee } from './entities/account-activation-fee.entity';
import { MonthlyRevenueSummary } from './entities/monthly-revenue-summary.entity';
import { IndividualRevenueDetail } from './entities/individual-revenue-detail.entity';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PrepaidBalance,
      PrepaidTransaction,
      MonthlyPlatformFee,
      AccountActivationFee,
      MonthlyRevenueSummary,
      IndividualRevenueDetail,
    ]),
    ScheduleModule.forRoot(),
    UsersModule,
    NotificationsModule,
  ],
  providers: [
    BalanceService,
    FeeCalculationService,
    RevenueCalculationService,
    AutoDeductionService,
    BalanceMonitorService,
    FeeCalculationScheduler,
  ],
  controllers: [BalanceController, FeeController],
  exports: [
    BalanceService,
    FeeCalculationService,
    RevenueCalculationService,
    AutoDeductionService,
    BalanceMonitorService,
    FeeCalculationScheduler,
  ],
})
export class FinanceModule {}
