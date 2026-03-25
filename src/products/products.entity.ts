import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Category } from '../categories/category.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  @ApiProperty()
  id: number;

  @Column({ unique: true })
  @ApiProperty({ example: 'Laptop Pro 14' })
  name: string;

  @Column({ unique: true })
  @ApiProperty({ example: 'laptop-pro-14' })
  slug: string;

  @Column({ nullable: true, type: 'text' })
  @ApiPropertyOptional()
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  @ApiProperty({ example: 1299.99 })
  price: number;

  @Column({ default: true })
  @ApiProperty()
  isActive: boolean;

  @Column()
  @ApiProperty()
  categoryId: number;

  @ManyToOne(() => Category, (cat) => cat.products, { nullable: true })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column('simple-array')
  @ApiProperty({ type: [String], example: ['electronics', 'laptop'] })
  tags: string[];

  // P1 fix: soft delete — keeps audit trail
  @DeleteDateColumn()
  deletedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
