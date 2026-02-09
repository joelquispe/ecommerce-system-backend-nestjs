import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { addMonths, startOfDay } from 'date-fns';
import { Subscription, SubscriptionStatus } from './entities/subscription.entity';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { SubscriptionPlansService } from '../subscription-plans/subscription-plans.service';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly subscriptionPlansService: SubscriptionPlansService,
  ) {}

  async create(userId: number, dto: CreateSubscriptionDto): Promise<Subscription> {
    const plan = await this.subscriptionPlansService.findOne(
      dto.subscriptionPlanId,
    );
    const startDate = startOfDay(new Date());
    const endDate = addMonths(startDate, plan.duration);

    const subscription = this.subscriptionRepository.create({
      userId,
      subscriptionPlanId: plan.id,
      startDate,
      endDate,
      status: SubscriptionStatus.ACTIVE,
    });
    return this.subscriptionRepository.save(subscription);
  }

  async findAllByUser(userId: number): Promise<Subscription[]> {
    return this.subscriptionRepository.find({
      where: { userId },
      relations: ['subscriptionPlan', 'subscriptionPlan.product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Subscription> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id, userId },
      relations: ['subscriptionPlan', 'subscriptionPlan.product'],
    });
    if (!subscription) {
      throw new ExceptionReciclable(
        'Subscription not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return this.ensureStatus(subscription);
  }

  async findActiveByUser(userId: number): Promise<Subscription[]> {
    const subscriptions = await this.subscriptionRepository.find({
      where: { userId, status: SubscriptionStatus.ACTIVE },
      relations: ['subscriptionPlan', 'subscriptionPlan.product'],
      order: { endDate: 'DESC' },
    });
    const results: Subscription[] = [];
    for (const s of subscriptions) {
      const updated = await this.ensureStatus(s);
      if (updated.status === SubscriptionStatus.ACTIVE) {
        results.push(updated);
      }
    }
    return results;
  }

  async cancel(id: number, userId: number): Promise<Subscription> {
    const subscription = await this.findOne(id, userId);
    if (subscription.status !== SubscriptionStatus.ACTIVE) {
      throw new ExceptionReciclable(
        `Cannot cancel subscription with status ${subscription.status}`,
        HttpStatus.BAD_REQUEST,
      );
    }
    subscription.status = SubscriptionStatus.CANCELLED;
    return this.subscriptionRepository.save(subscription);
  }

  async findOneForAdmin(id: number): Promise<Subscription> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id },
      relations: ['user', 'subscriptionPlan', 'subscriptionPlan.product'],
    });
    if (!subscription) {
      throw new ExceptionReciclable(
        'Subscription not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return this.ensureStatus(subscription);
  }

  async findAllForAdmin(): Promise<Subscription[]> {
    const subscriptions = await this.subscriptionRepository.find({
      relations: ['user', 'subscriptionPlan', 'subscriptionPlan.product'],
      order: { createdAt: 'DESC' },
    });
    const results: Subscription[] = [];
    for (const s of subscriptions) {
      results.push(await this.ensureStatus(s));
    }
    return results;
  }

  private async ensureStatus(
    subscription: Subscription,
  ): Promise<Subscription> {
    if (
      subscription.status === SubscriptionStatus.ACTIVE &&
      new Date() > new Date(subscription.endDate)
    ) {
      subscription.status = SubscriptionStatus.EXPIRED;
      await this.subscriptionRepository.save(subscription);
    }
    return subscription;
  }
}
