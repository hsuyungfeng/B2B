import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
} from 'typeorm';
import { User } from '../../users/entities';
import { B2cProduct } from './b2c-product.entity';
import { PickupPoint } from './pickup-point.entity';
import { PriceLock } from './price-lock.entity';
import { CancellationRequest } from './cancellation-request.entity';

export enum B2cOrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

@Entity('b2c_orders')
export class B2cOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  productId: string;

  @ManyToOne(() => B2cProduct)
  @JoinColumn({ name: 'productId' })
  product: B2cProduct;

  @Column()
  consumerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'consumerId' })
  consumer: User;

  @Column()
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leaderId' })
  leader: User;

  @Column({ nullable: true })
  pickupPointId: string;

  @ManyToOne(() => PickupPoint, { nullable: true })
  @JoinColumn({ name: 'pickupPointId' })
  pickupPoint: PickupPoint;

  @Column()
  quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tierPrice: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  totalAmount: number;

  @Column({
    type: 'enum',
    enum: B2cOrderStatus,
    default: B2cOrderStatus.PENDING,
  })
  status: B2cOrderStatus;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  priceLockId: string;

  @OneToOne(() => PriceLock, { nullable: true })
  @JoinColumn({ name: 'priceLockId' })
  priceLock: PriceLock;

  @Column({ type: 'timestamptz', nullable: true })
  canCancelUntil: Date;

  @Column({ nullable: true })
  cancellationRequestId: string;

  @OneToOne(() => CancellationRequest, { nullable: true })
  @JoinColumn({ name: 'cancellationRequestId' })
  cancellationRequest: CancellationRequest;

  @UpdateDateColumn()
  updatedAt: Date;
}
