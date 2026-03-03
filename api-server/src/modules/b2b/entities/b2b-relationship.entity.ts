import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities';

export enum RelationshipStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export enum RelationshipDetailStatus {
  PENDING = 'pending', // 待審核
  APPROVED = 'approved', // 已批准
  REJECTED = 'rejected', // 已拒絕
  SUSPENDED = 'suspended', // 已暫停
  TERMINATED = 'terminated', // 已終止
}

@Entity('b2b_relationships')
@Unique(['supplierId', 'leaderId'])
export class B2bRelationship {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  supplierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'supplierId' })
  supplier: User;

  @Column()
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leaderId' })
  leader: User;

  @Column({
    type: 'enum',
    enum: RelationshipStatus,
    default: RelationshipStatus.ACTIVE,
  })
  status: RelationshipStatus;

  @Column({
    type: 'enum',
    enum: RelationshipDetailStatus,
    default: RelationshipDetailStatus.PENDING,
    name: 'status_detail',
  })
  statusDetail: RelationshipDetailStatus;

  @Column({ default: true, name: 'requires_approval' })
  requiresApproval: boolean;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'distance_km',
  })
  distanceKm: number;

  @Column({ nullable: true, name: 'approved_at' })
  approvedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
