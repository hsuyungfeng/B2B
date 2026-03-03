import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities';
import { B2bProduct } from './b2b-product.entity';

export enum B2bOrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('b2b_orders')
export class B2bOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  productId: string;

  @ManyToOne(() => B2bProduct)
  @JoinColumn({ name: 'productId' })
  product: B2bProduct;

  @Column()
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leaderId' })
  leader: User;

  @Column()
  supplierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'supplierId' })
  supplier: User;

  @Column()
  quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tierPriceAtOrder: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  finalPrice: number;

  @Column({
    type: 'enum',
    enum: B2bOrderStatus,
    default: B2bOrderStatus.PENDING,
  })
  status: B2bOrderStatus;

  @Column({ nullable: true })
  settledAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
