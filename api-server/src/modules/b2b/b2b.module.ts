import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { B2bProductsService } from './products/b2b-products.service';
import { B2bProductsController } from './products/b2b-products.controller';
import { B2bOrdersService } from './orders/b2b-orders.service';
import { B2bOrdersController } from './orders/b2b-orders.controller';
import { B2bRelationshipsService } from './relationships/b2b-relationships.service';
import { EnhancedB2bRelationshipsService } from './relationships/enhanced-b2b-relationships.service';
import { B2bRelationshipsController } from './relationships/b2b-relationships.controller';
import { EnhancedB2bRelationshipsController } from './controllers/enhanced-b2b-relationships.controller';
import { B2bCategoriesService } from './categories/b2b-categories.service';
import { B2bCategoriesController } from './categories/b2b-categories.controller';
import { B2bProduct } from './entities/b2b-product.entity';
import { B2bPriceTier } from './entities/b2b-price-tier.entity';
import { B2bCategory } from './entities/b2b-category.entity';
import { B2bOrder } from './entities/b2b-order.entity';
import { B2bRelationship } from './entities/b2b-relationship.entity';
import { B2bRelationshipRequest } from './entities/b2b-relationship-request.entity';
import { User } from '../users/entities';
import { SharedModule } from '../shared/shared.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      B2bProduct,
      B2bPriceTier,
      B2bCategory,
      B2bOrder,
      B2bRelationship,
      B2bRelationshipRequest,
      User,
    ]),
    SharedModule,
  ],
  providers: [
    B2bProductsService,
    B2bOrdersService,
    B2bRelationshipsService,
    EnhancedB2bRelationshipsService,
    B2bCategoriesService,
  ],
  controllers: [
    B2bProductsController,
    B2bOrdersController,
    B2bRelationshipsController,
    EnhancedB2bRelationshipsController,
    B2bCategoriesController,
  ],
  exports: [
    TypeOrmModule.forFeature([B2bProduct]),
    B2bProductsService,
    B2bOrdersService,
    B2bRelationshipsService,
    EnhancedB2bRelationshipsService,
    B2bCategoriesService,
  ],
})
export class B2bModule {}
