import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { ProductsService } from '../products/products.service';

@Injectable()
export class SubscriptionPlansService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    private readonly productsService: ProductsService,
  ) {}

  async create(dto: CreateSubscriptionPlanDto): Promise<SubscriptionPlan> {
    await this.productsService.findOne(dto.productId);
    const plan = this.planRepository.create(dto);
    return this.planRepository.save(plan);
  }

  async findAll(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({
      relations: ['product'],
      order: { id: 'ASC' },
    });
  }

  async findByProduct(productId: number): Promise<SubscriptionPlan[]> {
    await this.productsService.findOne(productId);
    return this.planRepository.find({
      where: { productId },
      relations: ['product'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<SubscriptionPlan> {
    const plan = await this.planRepository.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!plan) {
      throw new ExceptionReciclable(
        'Subscription plan not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return plan;
  }

  async update(id: number, dto: UpdateSubscriptionPlanDto): Promise<SubscriptionPlan> {
    const plan = await this.findOne(id);
    if (dto.productId) {
      await this.productsService.findOne(dto.productId);
    }
    Object.assign(plan, dto);
    return this.planRepository.save(plan);
  }

  async remove(id: number): Promise<void> {
    const plan = await this.findOne(id);
    await this.planRepository.remove(plan);
  }
}
