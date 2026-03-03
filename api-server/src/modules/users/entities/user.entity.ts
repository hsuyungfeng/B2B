import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { UserRole, UserStatus } from './user-role.enum';
import { SupplierProfile } from './supplier-profile.entity';
import { LeaderProfile } from './leader-profile.entity';
import { ConsumerProfile } from './consumer-profile.entity';
import { UserVerification } from './user-verification.entity';
import { VerificationDocument } from './verification-document.entity';
import { SupplierCompanyInfo } from './supplier-company-info.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  email: string;

  @Column({ unique: true, nullable: true })
  phone: string;

  @Column()
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.CONSUMER,
  })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.PENDING,
  })
  status: UserStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToOne(() => SupplierProfile, (profile) => profile.user, {
    nullable: true,
  })
  supplierProfile: SupplierProfile;

  @OneToOne(() => LeaderProfile, (profile) => profile.user, { nullable: true })
  leaderProfile: LeaderProfile;

  @OneToOne(() => ConsumerProfile, (profile) => profile.user, {
    nullable: true,
  })
  consumerProfile: ConsumerProfile;

  @OneToOne(() => UserVerification, (verification) => verification.user, {
    nullable: true,
  })
  userVerification: UserVerification;

  @OneToOne(() => SupplierCompanyInfo, (companyInfo) => companyInfo.user, {
    nullable: true,
  })
  supplierCompanyInfo: SupplierCompanyInfo;

  @OneToMany(() => VerificationDocument, (document) => document.user, {
    nullable: true,
  })
  verificationDocuments: VerificationDocument[];
}
