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

@Entity('supplier_company_info')
export class SupplierCompanyInfo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (user) => user.id, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({ name: 'company_type' })
  companyType: string;

  @Column({ name: 'business_scope' })
  businessScope: string;

  @Column({ name: 'establishment_date' })
  establishmentDate: Date;

  @Column({ name: 'capital_amount' })
  capitalAmount: number;

  @Column({ name: 'employee_count' })
  employeeCount: number;

  @Column({ name: 'annual_revenue', nullable: true })
  annualRevenue: number;

  @Column({ name: 'bank_name' })
  bankName: string;

  @Column({ name: 'bank_account_number' })
  bankAccountNumber: string;

  @Column({ name: 'bank_account_holder' })
  bankAccountHolder: string;

  @Column({ name: 'contact_person' })
  contactPerson: string;

  @Column({ name: 'contact_email' })
  contactEmail: string;

  @Column({ name: 'contact_phone' })
  contactPhone: string;

  @Column({ name: 'website', nullable: true })
  website: string;

  @Column({ name: 'business_hours', nullable: true })
  businessHours: string;

  @Column({ name: 'delivery_areas', type: 'json', nullable: true })
  deliveryAreas: string[];

  @Column({ name: 'minimum_order_amount', default: 0 })
  minimumOrderAmount: number;

  @Column({ name: 'delivery_fee', default: 0 })
  deliveryFee: number;

  @Column({ name: 'return_policy', nullable: true })
  returnPolicy: string;

  @Column({ name: 'quality_certifications', type: 'json', nullable: true })
  qualityCertifications: string[];

  @Column({ name: 'is_verified_supplier', default: false })
  isVerifiedSupplier: boolean;

  @Column({ name: 'supplier_rating', default: 0 })
  supplierRating: number;

  @Column({ name: 'total_transactions', default: 0 })
  totalTransactions: number;

  @Column({ name: 'success_rate', default: 0 })
  successRate: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
