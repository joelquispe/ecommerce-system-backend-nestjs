import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Coupon } from './entities/coupon.entity';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  discount?: number;
  finalAmount?: number;
  message?: string;
}

@Injectable()
export class CouponsService {
  constructor(
    @InjectRepository(Coupon)
    private readonly couponRepository: Repository<Coupon>,
  ) {}

  async create(dto: CreateCouponDto): Promise<Coupon> {
    const existing = await this.couponRepository.findOne({
      where: { code: dto.code.toUpperCase() },
    });
    if (existing) {
      throw new ExceptionReciclable(
        `Coupon code '${dto.code}' already exists`,
        HttpStatus.CONFLICT,
      );
    }
    const coupon = this.couponRepository.create({
      ...dto,
      code: dto.code.toUpperCase(),
      expiresAt: new Date(dto.expiresAt),
    });
    return this.couponRepository.save(coupon);
  }

  async findAll(): Promise<Coupon[]> {
    return this.couponRepository.find({
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Coupon> {
    const coupon = await this.couponRepository.findOne({ where: { id } });
    if (!coupon) {
      throw new ExceptionReciclable('Coupon not found', HttpStatus.NOT_FOUND);
    }
    return coupon;
  }

  async findByCode(code: string): Promise<Coupon | null> {
    return this.couponRepository.findOne({
      where: { code: code.toUpperCase() },
    });
  }

  async validate(
    code: string,
    subtotal?: number,
  ): Promise<CouponValidationResult> {
    const coupon = await this.findByCode(code);
    if (!coupon) {
      return { valid: false, message: 'Invalid coupon code' };
    }
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const expiresAt = new Date(coupon.expiresAt);
    expiresAt.setHours(0, 0, 0, 0);
    if (expiresAt < now) {
      return { valid: false, message: 'Coupon has expired' };
    }
    let discount = 0;
    let finalAmount: number | undefined;
    if (subtotal !== undefined && subtotal > 0) {
      if (coupon.discountType === 'FIXED') {
        discount = Math.min(Number(coupon.discountValue), subtotal);
      } else {
        discount = (subtotal * Number(coupon.discountValue)) / 100;
      }
      finalAmount = Math.max(0, subtotal - discount);
    }
    return {
      valid: true,
      coupon,
      discount,
      finalAmount: finalAmount ?? subtotal,
    };
  }

  async calculateDiscount(
    code: string,
    subtotal: number,
  ): Promise<{ discount: number; finalAmount: number }> {
    const result = await this.validate(code, subtotal);
    if (!result.valid) {
      throw new ExceptionReciclable(
        result.message ?? 'Invalid coupon',
        HttpStatus.BAD_REQUEST,
      );
    }
    return {
      discount: result.discount ?? 0,
      finalAmount: result.finalAmount ?? subtotal,
    };
  }

  async update(id: number, dto: UpdateCouponDto): Promise<Coupon> {
    const coupon = await this.findOne(id);
    if (dto.code && dto.code.toUpperCase() !== coupon.code) {
      const existing = await this.couponRepository.findOne({
        where: { code: dto.code.toUpperCase() },
      });
      if (existing) {
        throw new ExceptionReciclable(
          `Coupon code '${dto.code}' already exists`,
          HttpStatus.CONFLICT,
        );
      }
    }
    Object.assign(coupon, {
      ...dto,
      code: dto.code ? dto.code.toUpperCase() : coupon.code,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : coupon.expiresAt,
    });
    return this.couponRepository.save(coupon);
  }

  async remove(id: number): Promise<void> {
    const coupon = await this.findOne(id);
    await this.couponRepository.remove(coupon);
  }
}
