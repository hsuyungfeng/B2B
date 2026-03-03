import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { B2cOrder } from './b2c-order.entity';
import { B2cProduct } from './b2c-product.entity';
import { B2cPriceTier } from './b2c-price-tier.entity';

@Entity('price_locks')
@Index('idx_price_locks_order_id', ['orderId'])
@Index('idx_price_locks_product_id', ['productId'])
@Index('idx_price_locks_expires_at', ['expiresAt'])
export class PriceLock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderId: string;

  @ManyToOne(() => B2cOrder, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: B2cOrder;

  @Column()
  productId: string;

  @ManyToOne(() => B2cProduct)
  @JoinColumn({ name: 'productId' })
  product: B2cProduct;

  @Column({ nullable: true })
  priceTierId: string;

  @ManyToOne(() => B2cPriceTier, { nullable: true })
  @JoinColumn({ name: 'priceTierId' })
  priceTier: B2cPriceTier;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  lockedPrice: number;

  @Column({ type: 'timestamptz' })
  lockedAt: Date;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
