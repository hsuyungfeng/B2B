import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities';
import { B2bProduct } from '../../b2b/entities';

export enum ProductStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  CLOSED = 'closed',
  PAUSED = 'paused',
}

@Entity('b2c_products')
export class B2cProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leaderId' })
  leader: User;

  @Column({ nullable: true })
  sourceB2bProductId: string;

  @ManyToOne(() => B2bProduct, { nullable: true })
  @JoinColumn({ name: 'sourceB2bProductId' })
  sourceB2bProduct: B2bProduct;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column('simple-array', { nullable: true })
  images: string[];

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  retailPrice: number;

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
