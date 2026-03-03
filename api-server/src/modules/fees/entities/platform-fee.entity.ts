import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User, UserRole } from '../../users/entities';

export enum FeeStatus {
  UNPAID = 'unpaid',
  PAID = 'paid',
  OVERDUE = 'overdue',
}

@Entity('platform_fees')
export class PlatformFee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({
    type: 'enum',
    enum: UserRole,
  })
  userType: UserRole;

  @Column({ length: 7 })
  period: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  orderTotal: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  feeAmount: number;

  @Column({ type: 'decimal', precision: 5, scale: 4 })
  feeRate: number;

  @Column({
    type: 'enum',
    enum: FeeStatus,
    default: FeeStatus.UNPAID,
  })
  status: FeeStatus;

  @Column({ nullable: true })
  dueDate: Date;

  @CreateDateColumn()
  createdAt: Date;
}
