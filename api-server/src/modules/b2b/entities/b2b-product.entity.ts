import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities';
import { B2bCategory } from './b2b-category.entity';

export enum ProductStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  CLOSED = 'closed',
  PAUSED = 'paused',
}

@Entity('b2b_products')
export class B2bProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  supplierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'supplierId' })
  supplier: User;

  @Column({ nullable: true })
  categoryId: string;

  @ManyToOne(() => B2bCategory, { nullable: true })
  @JoinColumn({ name: 'categoryId' })
  category: B2bCategory;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column('simple-array', { nullable: true })
  images: string[];

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  basePrice: number;

  @Column({ default: 0 })
  capacity: number;

  @Column({ default: 0 })
  totalOrdered: number;

  @Column({
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.DRAFT,
  })
  status: ProductStatus;

  @Column({ nullable: true })
  timeStart: Date;

  @Column({ nullable: true })
  timeEnd: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
