import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';

@Entity('b2b_categories')
export class B2bCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  parentId: string;

  @ManyToOne(() => B2bCategory, { nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent: B2bCategory;

  @OneToMany(() => B2bCategory, (category) => category.parent)
  children: B2bCategory[];

  @Column({ default: 1 })
  level: number;

  @Column({ default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;
}
