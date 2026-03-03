import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { VerificationLevel, VerificationStatus } from './verification.enum';

@Entity('user_verifications')
export class UserVerification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (user) => user.id, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({
    type: 'enum',
    enum: VerificationLevel,
    default: VerificationLevel.LEVEL_0,
  })
  verificationLevel: VerificationLevel;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.PENDING,
  })
  verificationStatus: VerificationStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  realName: string | null;

  @Column({
    name: 'id_number',
    type: 'varchar',
    length: 50,
    nullable: true,
    unique: true,
  })
  idNumber: string | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate: Date | null;

  @Column({
    name: 'tax_id',
    type: 'varchar',
    length: 20,
    nullable: true,
    unique: true,
  })
  taxId: string | null;

  @Column({
    name: 'company_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  companyName: string | null;

  @Column({ name: 'company_address', type: 'text', nullable: true })
  companyAddress: string | null;

  @Column({
    name: 'company_phone',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  companyPhone: string | null;

  @Column({ name: 'is_verified_by_email', type: 'boolean', default: false })
  isVerifiedByEmail: boolean;

  @Column({ name: 'is_verified_by_app', type: 'boolean', default: false })
  isVerifiedByApp: boolean;

  @Column({ name: 'email_verified_at', type: 'timestamp', nullable: true })
  emailVerifiedAt: Date | null;

  @Column({ name: 'app_verified_at', type: 'timestamp', nullable: true })
  appVerifiedAt: Date | null;

  @Column({
    name: 'verification_expires_at',
    type: 'timestamp',
    nullable: true,
  })
  verificationExpiresAt: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @Column({ name: 'reviewed_by', type: 'varchar', length: 255, nullable: true })
  reviewedBy: string | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
