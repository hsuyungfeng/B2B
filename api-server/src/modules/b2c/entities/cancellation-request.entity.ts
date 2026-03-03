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
import { User } from '../../users/entities';

export enum CancellationRequestType {
  AUTO = 'auto',
  MANUAL = 'manual',
}

export enum CancellationRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PROCESSED = 'processed',
}

@Entity('cancellation_requests')
@Index('idx_cancellation_requests_order_id', ['orderId'])
@Index('idx_cancellation_requests_user_id', ['userId'])
@Index('idx_cancellation_requests_status', ['status'])
@Index('idx_cancellation_requests_created_at', ['createdAt'])
export class CancellationRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderId: string;

  @ManyToOne(() => B2cOrder, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: B2cOrder;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({
    type: 'enum',
    enum: CancellationRequestType,
  })
  requestType: CancellationRequestType;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column('text', { array: true, nullable: true })
  proofDocuments: string[];

  @Column({
    type: 'enum',
    enum: CancellationRequestStatus,
    default: CancellationRequestStatus.PENDING,
  })
  status: CancellationRequestStatus;

  @Column({ nullable: true })
  reviewerId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewerId' })
  reviewer: User;

  @Column({ type: 'text', nullable: true })
  reviewNotes: string;

  @Column({ type: 'timestamptz', nullable: true })
  reviewedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  processedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
