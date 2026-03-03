import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities';

export enum RelationshipRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Entity('b2b_relationship_requests')
@Unique(['supplierId', 'leaderId', 'status'])
export class B2bRelationshipRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'supplier_id' })
  supplierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'supplier_id' })
  supplier: User;

  @Column({ name: 'leader_id' })
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leader_id' })
  leader: User;

  @Column({
    type: 'enum',
    enum: RelationshipRequestStatus,
    default: RelationshipRequestStatus.PENDING,
  })
  status: RelationshipRequestStatus;

  @Column({ name: 'requester_role', length: 20 })
  requesterRole: 'supplier' | 'leader';

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'distance_km',
  })
  distanceKm: number;

  @Column({ type: 'text', nullable: true, name: 'rejection_reason' })
  rejectionReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ nullable: true, name: 'responded_at' })
  respondedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
