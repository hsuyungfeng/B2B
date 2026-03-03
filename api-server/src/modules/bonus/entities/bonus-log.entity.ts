import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User, UserRole } from '../../users/entities';

export enum BonusStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('bonus_logs')
export class BonusLog {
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

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  balance: number;

  @Column({ nullable: true })
  orderId: string;

  @Column({ nullable: true })
  reason: string;

  @Column({
    type: 'enum',
    enum: BonusStatus,
    default: BonusStatus.COMPLETED,
  })
  status: BonusStatus;

  @CreateDateColumn()
  createdAt: Date;
}
