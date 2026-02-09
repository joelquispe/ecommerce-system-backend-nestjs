import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum DiscountType {
  FIXED = 'FIXED',
  PERCENT = 'PERCENT',
}

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({
    type: 'enum',
    enum: DiscountType,
    name: 'discount_type',
  })
  discountType: DiscountType;

  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'discount_value' })
  discountValue: number;

  @Column({ type: 'date', name: 'expires_at' })
  expiresAt: Date;
}
