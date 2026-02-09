import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { OrderStatus } from '../orders/entities/order.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly ordersService: OrdersService,
  ) {}

  async create(userId: number, dto: CreatePaymentDto): Promise<Payment> {
    const order = await this.ordersService.findOne(dto.orderId, userId);
    if (order.status !== OrderStatus.PENDING) {
      throw new ExceptionReciclable(
        `Order is not pending (status: ${order.status})`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const pendingPayment = await this.paymentRepository.findOne({
      where: { orderId: dto.orderId, status: PaymentStatus.PENDING },
    });
    if (pendingPayment) {
      throw new ExceptionReciclable(
        'Order already has a pending payment',
        HttpStatus.CONFLICT,
      );
    }
    const payment = this.paymentRepository.create({
      ...dto,
      status: PaymentStatus.PENDING,
    });
    return this.paymentRepository.save(payment);
  }

  async findAllByOrder(orderId: number, userId: number): Promise<Payment[]> {
    await this.ordersService.findOne(orderId, userId);
    return this.paymentRepository.find({
      where: { orderId },
      relations: ['order'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order'],
    });
    if (!payment) {
      throw new ExceptionReciclable('Payment not found', HttpStatus.NOT_FOUND);
    }
    if (payment.order.userId !== userId) {
      throw new ExceptionReciclable('Payment not found', HttpStatus.NOT_FOUND);
    }
    return payment;
  }

  async updateStatus(
    id: number,
    dto: UpdatePaymentStatusDto,
    userId?: number,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order'],
    });
    if (!payment) {
      throw new ExceptionReciclable('Payment not found', HttpStatus.NOT_FOUND);
    }
    if (userId && payment.order.userId !== userId) {
      throw new ExceptionReciclable('Payment not found', HttpStatus.NOT_FOUND);
    }
    payment.status = dto.status;
    if (dto.transactionCode !== undefined) {
      payment.transactionCode = dto.transactionCode;
    }
    const saved = await this.paymentRepository.save(payment);
    if (dto.status === PaymentStatus.PAID) {
      await this.ordersService.updateStatus(
        payment.orderId,
        { status: OrderStatus.PAID },
      );
    }
    return saved;
  }

  async findAllForAdmin(): Promise<Payment[]> {
    return this.paymentRepository.find({
      relations: ['order', 'order.user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOneForAdmin(id: number): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.user'],
    });
    if (!payment) {
      throw new ExceptionReciclable('Payment not found', HttpStatus.NOT_FOUND);
    }
    return payment;
  }

  async updateStatusAdmin(id: number, dto: UpdatePaymentStatusDto): Promise<Payment> {
    return this.updateStatus(id, dto);
  }
}
