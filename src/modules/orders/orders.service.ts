import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { CartsService } from '../carts/carts.service';
import { AddressesService } from '../addresses/addresses.service';
import { ProductVariantsService } from '../products/product-variants.service';
import { CouponsService } from '../coupons/coupons.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    private readonly cartsService: CartsService,
    private readonly addressesService: AddressesService,
    private readonly productVariantsService: ProductVariantsService,
    private readonly couponsService: CouponsService,
  ) {}

  async checkout(userId: number, dto: CheckoutDto): Promise<Order> {
    const cart = await this.cartsService.getOrCreateCart(userId);
    if (!cart.items?.length) {
      throw new ExceptionReciclable(
        'Cart is empty',
        HttpStatus.BAD_REQUEST,
      );
    }
    await this.addressesService.findOne(dto.addressId, userId);

    let total = 0;
    const orderItems: { variantId: number; price: number; quantity: number }[] = [];

    for (const item of cart.items) {
      const variant = await this.productVariantsService.findVariantById(
        item.productVariantId,
      );
      if (variant.stock < item.quantity) {
        throw new ExceptionReciclable(
          `Insufficient stock for ${variant.sku}. Available: ${variant.stock}`,
          HttpStatus.BAD_REQUEST,
        );
      }
      const price = Number(variant.price);
      total += price * item.quantity;
      orderItems.push({
        variantId: item.productVariantId,
        price,
        quantity: item.quantity,
      });
    }

    let couponId: number | null = null;
    if (dto.couponCode) {
      const { discount, finalAmount } =
        await this.couponsService.calculateDiscount(dto.couponCode, total);
      total = finalAmount;
      const coupon = await this.couponsService.findByCode(dto.couponCode);
      if (coupon) couponId = coupon.id;
    }

    const order = this.orderRepository.create({
      userId,
      addressId: dto.addressId,
      total,
      couponId,
      status: OrderStatus.PENDING,
    });
    const savedOrder = await this.orderRepository.save(order);

    for (const oi of orderItems) {
      const orderItem = this.orderItemRepository.create({
        orderId: savedOrder.id,
        productVariantId: oi.variantId,
        price: oi.price,
        quantity: oi.quantity,
      });
      await this.orderItemRepository.save(orderItem);
      await this.productVariantsService.updateStock(oi.variantId, -oi.quantity);
    }

    await this.cartsService.clearCart(userId);

    return this.findOne(savedOrder.id, userId);
  }

  async findAllByUser(userId: number): Promise<Order[]> {
    return this.orderRepository.find({
      where: { userId },
      relations: ['address', 'items', 'items.productVariant', 'items.productVariant.product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, userId },
      relations: ['address', 'items', 'items.productVariant', 'items.productVariant.product'],
    });
    if (!order) {
      throw new ExceptionReciclable('Order not found', HttpStatus.NOT_FOUND);
    }
    return order;
  }

  async updateStatus(
    id: number,
    dto: UpdateOrderStatusDto,
    userId?: number,
  ): Promise<Order> {
    const order = userId
      ? await this.findOne(id, userId)
      : await this.findOneForAdmin(id);
    order.status = dto.status;
    return this.orderRepository.save(order);
  }

  async cancel(id: number, userId: number): Promise<Order> {
    const order = await this.findOne(id, userId);
    if (order.status !== OrderStatus.PENDING) {
      throw new ExceptionReciclable(
        `Cannot cancel order with status ${order.status}`,
        HttpStatus.BAD_REQUEST,
      );
    }
    for (const item of order.items) {
      await this.productVariantsService.updateStock(
        item.productVariantId,
        item.quantity,
      );
    }
    order.status = OrderStatus.CANCELLED;
    return this.orderRepository.save(order);
  }

  async findAllForAdmin(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: ['user', 'address', 'items', 'items.productVariant', 'items.productVariant.product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneForAdmin(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['user', 'address', 'items', 'items.productVariant', 'items.productVariant.product'],
    });
    if (!order) {
      throw new ExceptionReciclable('Order not found', HttpStatus.NOT_FOUND);
    }
    return order;
  }
}
