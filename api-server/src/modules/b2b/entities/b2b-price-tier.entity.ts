import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { B2bProduct } from './b2b-product.entity';

@Entity('b2b_price_tiers')
export class B2bPriceTier {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  productId: string;

  @ManyToOne(() => B2bProduct, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: B2bProduct;

  @Column()
  minQuantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tierPrice: number;

  @CreateDateColumn()
  createdAt: Date;
}
