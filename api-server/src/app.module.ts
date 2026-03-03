import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { B2bModule } from './modules/b2b/b2b.module';
import { B2cModule } from './modules/b2c/b2c.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { BonusModule } from './modules/bonus/bonus.module';
import { FeesModule } from './modules/fees/fees.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CartModule } from './modules/cart/cart.module';
import { SettingsModule } from './modules/settings/settings.module';
import { FinanceModule } from './modules/finance/finance.module';
import { VerificationModule } from './modules/verification/verification.module';
import { CartItem } from './modules/cart/entities/cart-item.entity';
import { User } from './modules/users/entities/user.entity';
import { SupplierProfile } from './modules/users/entities/supplier-profile.entity';
import { LeaderProfile } from './modules/users/entities/leader-profile.entity';
import { ConsumerProfile } from './modules/users/entities/consumer-profile.entity';
import { B2bCategory } from './modules/b2b/entities/b2b-category.entity';
import { B2bProduct } from './modules/b2b/entities/b2b-product.entity';
import { B2bPriceTier } from './modules/b2b/entities/b2b-price-tier.entity';
import { B2bOrder } from './modules/b2b/entities/b2b-order.entity';
import { B2bRelationship } from './modules/b2b/entities/b2b-relationship.entity';
import { PickupPoint } from './modules/b2c/entities/pickup-point.entity';
import { B2cProduct } from './modules/b2c/entities/b2c-product.entity';
import { B2cPriceTier } from './modules/b2c/entities/b2c-price-tier.entity';
import { B2cOrder } from './modules/b2c/entities/b2c-order.entity';
import { PriceLock } from './modules/b2c/entities/price-lock.entity';
import { CancellationRequest } from './modules/b2c/entities/cancellation-request.entity';
import { BonusLog } from './modules/bonus/entities/bonus-log.entity';
import { PlatformFee } from './modules/fees/entities/platform-fee.entity';
import { PaymentRecord } from './modules/payments/entities/payment-record.entity';
import { Invitation } from './modules/invitations/entities/invitation.entity';
import { Notification } from './modules/notifications/entities/notification.entity';
import { PlatformSetting } from './modules/settings/entities/platform-setting.entity';
import { PrepaidBalance } from './modules/finance/entities/prepaid-balance.entity';
import { PrepaidTransaction } from './modules/finance/entities/prepaid-transaction.entity';
import { MonthlyPlatformFee } from './modules/finance/entities/monthly-platform-fee.entity';
import { AccountActivationFee } from './modules/finance/entities/account-activation-fee.entity';
import { MonthlyRevenueSummary } from './modules/finance/entities/monthly-revenue-summary.entity';
import { IndividualRevenueDetail } from './modules/finance/entities/individual-revenue-detail.entity';
import { UserVerification } from './modules/users/entities/user-verification.entity';
import { VerificationDocument } from './modules/users/entities/verification-document.entity';
import { SupplierCompanyInfo } from './modules/users/entities/supplier-company-info.entity';
import configuration from './config/configuration';

const entities = [
  User,
  SupplierProfile,
  LeaderProfile,
  ConsumerProfile,
  B2bCategory,
  B2bProduct,
  B2bPriceTier,
  B2bOrder,
  B2bRelationship,
  PickupPoint,
  B2cProduct,
  B2cPriceTier,
  B2cOrder,
  PriceLock,
  CancellationRequest,
  BonusLog,
  PlatformFee,
  PaymentRecord,
  Invitation,
  Notification,
  PlatformSetting,
  CartItem,
  PrepaidBalance,
  PrepaidTransaction,
  MonthlyPlatformFee,
  AccountActivationFee,
  MonthlyRevenueSummary,
  IndividualRevenueDetail,
  UserVerification,
  VerificationDocument,
  SupplierCompanyInfo,
];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.database'),
        entities,
        synchronize: configService.get<string>('node_env') !== 'production',
        logging: process.env.NODE_ENV === 'development',
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    B2bModule,
    B2cModule,
    InvitationsModule,
    BonusModule,
    FeesModule,
    PaymentsModule,
    NotificationsModule,
    CartModule,
    SettingsModule,
    FinanceModule,
    VerificationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
