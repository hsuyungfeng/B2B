import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { PickupPointsService } from './pickup-points/pickup-points.service';
import { PickupPointsController } from './pickup-points/pickup-points.controller';
import { B2cProductsService } from './products/b2c-products.service';
import { B2cProductsController } from './products/b2c-products.controller';
import { B2cOrdersService } from './orders/b2c-orders.service';
import { B2cOrdersController } from './orders/b2c-orders.controller';
import { PriceLockService } from './services/price-lock.service';
import { CancellationService } from './services/cancellation.service';
import { ProductExpirationService } from './services/product-expiration.service';
import { PriceLockController } from './controllers/price-lock.controller';
import { ProductExpirationController } from './controllers/product-expiration.controller';
import { PickupPoint } from './entities/pickup-point.entity';
import { B2cProduct } from './entities/b2c-product.entity';
import { B2cPriceTier } from './entities/b2c-price-tier.entity';
import { B2cOrder } from './entities/b2c-order.entity';
import { PriceLock } from './entities/price-lock.entity';
import { CancellationRequest } from './entities/cancellation-request.entity';
import { B2bProduct } from '../b2b/entities';
import { User } from '../users/entities/user.entity';
import { B2bModule } from '../b2b/b2b.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      PickupPoint,
      B2cProduct,
      B2cPriceTier,
      B2cOrder,
      PriceLock,
      CancellationRequest,
      User,
    ]),
    B2bModule,
  ],
  providers: [
    PickupPointsService,
    B2cProductsService,
    B2cOrdersService,
    PriceLockService,
    CancellationService,
    ProductExpirationService,
  ],
  controllers: [
    PickupPointsController,
    B2cProductsController,
    B2cOrdersController,
    PriceLockController,
    ProductExpirationController,
  ],
  exports: [
    PickupPointsService,
    B2cProductsService,
    B2cOrdersService,
    PriceLockService,
    CancellationService,
    ProductExpirationService,
  ],
})
export class B2cModule {}
