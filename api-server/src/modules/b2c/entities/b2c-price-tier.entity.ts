import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { B2cProduct } from './b2c-product.entity';

@Entity('b2c_price_tiers')
export class B2cPriceTier {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  productId: string;

  @ManyToOne(() => B2cProduct, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: B2cProduct;

  @Column()
  minQuantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tierPrice: number;

  @CreateDateColumn()
  createdAt: Date;
}
