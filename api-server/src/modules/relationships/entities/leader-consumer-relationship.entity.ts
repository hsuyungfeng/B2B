import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { User } from '../../users/entities';
import { Invitation } from '../../invitations/entities/invitation.entity';

export enum LeaderConsumerRelationshipStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BLOCKED = 'blocked',
}

@Entity('leader_consumer_relationships')
@Unique(['leaderId', 'consumerId'])
export class LeaderConsumerRelationship {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'leader_id' })
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leader_id' })
  leader: User;

  @Column({ name: 'consumer_id' })
  consumerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'consumer_id' })
  consumer: User;

  @Column({
    type: 'enum',
    enum: LeaderConsumerRelationshipStatus,
    default: LeaderConsumerRelationshipStatus.ACTIVE,
  })
  status: LeaderConsumerRelationshipStatus;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'distance_km',
  })
  distanceKm: number;

  @Column({ nullable: true, name: 'invitation_id' })
  invitationId: string;

  @ManyToOne(() => Invitation, { nullable: true })
  @JoinColumn({ name: 'invitation_id' })
  invitation: Invitation;

  @Column({ default: 0, name: 'total_orders' })
  totalOrders: number;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    name: 'total_amount',
  })
  totalAmount: number;

  @Column({ nullable: true, name: 'last_order_at' })
  lastOrderAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

// 創建索引 - 這些註釋應該在類定義之外
// @Index('idx_leader_consumer_leader', ['leaderId'])
// @Index('idx_leader_consumer_consumer', ['consumerId'])
// @Index('idx_leader_consumer_status', ['status'])
