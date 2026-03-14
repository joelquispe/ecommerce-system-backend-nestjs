import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Product, ProductType } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { VariantAttributeValue } from './entities/variant-attribute-value.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductWithVariantsDto } from './dto/create-product-with-variants.dto';
import { CreateProductWithPlansDto } from './dto/create-product-with-plans.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { SubscriptionPlan } from '../subscription-plans/entities/subscription-plan.entity';
import { CategoriesService } from '../categories/categories.service';
import { AttributesService } from '../attributes/attributes.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(VariantAttributeValue)
    private readonly vavRepository: Repository<VariantAttributeValue>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    private readonly categoriesService: CategoriesService,
    private readonly attributesService: AttributesService,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    await this.categoriesService.findOne(createProductDto.categoryId);
    const product = this.productRepository.create({
      ...createProductDto,
      type: createProductDto.type ?? ProductType.SIMPLE,
      isActive: createProductDto.isActive ?? true,
    });
    return this.productRepository.save(product);
  }

  async createWithVariants(
    dto: CreateProductWithVariantsDto,
  ): Promise<Product> {
    if (!dto.variants?.length) {
      throw new ExceptionReciclable(
        'At least one variant is required',
        HttpStatus.BAD_REQUEST,
      );
    }
    await this.categoriesService.findOne(dto.categoryId);

    const skuSet = new Set<string>();
    for (const v of dto.variants) {
      if (skuSet.has(v.sku)) {
        throw new ExceptionReciclable(
          `Duplicate SKU '${v.sku}' in variants`,
          HttpStatus.BAD_REQUEST,
        );
      }
      skuSet.add(v.sku);
      const existingSku = await this.variantRepository.findOne({
        where: { sku: v.sku },
      });
      if (existingSku) {
        throw new ExceptionReciclable(
          `SKU '${v.sku}' already exists`,
          HttpStatus.CONFLICT,
        );
      }
    }

    const product = this.productRepository.create({
      categoryId: dto.categoryId,
      name: dto.name,
      description: dto.description ?? null,
      type: dto.type ?? ProductType.VARIANT,
      isActive: dto.isActive ?? true,
    });
    const savedProduct = await this.productRepository.save(product);

    for (const v of dto.variants) {
      const variant = this.variantRepository.create({
        productId: savedProduct.id,
        sku: v.sku,
        price: v.price,
        stock: v.stock ?? 0,
        imageUrl: v.imageUrl ?? null,
      });
      const savedVariant = await this.variantRepository.save(variant);
      if (v.attributeValueIds?.length) {
        for (const avId of v.attributeValueIds) {
          await this.attributesService.findValueById(avId);
          const vav = this.vavRepository.create({
            productVariantId: savedVariant.id,
            attributeValueId: avId,
          });
          await this.vavRepository.save(vav);
        }
      }
    }

    return this.findOne(savedProduct.id);
  }

  async createWithPlans(dto: CreateProductWithPlansDto): Promise<Product> {
    if (!dto.plans?.length) {
      throw new ExceptionReciclable(
        'At least one subscription plan is required',
        HttpStatus.BAD_REQUEST,
      );
    }
    await this.categoriesService.findOne(dto.categoryId);

    const product = this.productRepository.create({
      categoryId: dto.categoryId,
      name: dto.name,
      description: dto.description ?? null,
      type: ProductType.SUBSCRIPTION,
      isActive: dto.isActive ?? true,
    });
    const savedProduct = await this.productRepository.save(product);

    for (const p of dto.plans) {
      const plan = this.planRepository.create({
        productId: savedProduct.id,
        name: p.name,
        price: p.price,
        interval: p.interval,
        duration: p.duration,
      });
      await this.planRepository.save(plan);
    }

    return this.findOne(savedProduct.id);
  }

  async findAll(activeOnly = false): Promise<Product[]> {
    const where = activeOnly ? { isActive: true } : {};
    return this.productRepository.find({
      where,
      relations: ['category', 'variants', 'images', 'subscriptionPlans'],
      order: { id: 'ASC' },
    });
  }

  async findByCategory(categoryId: number, activeOnly = false): Promise<Product[]> {
    const where: Record<string, unknown> = { categoryId };
    if (activeOnly) where.isActive = true;
    return this.productRepository.find({
      where,
      relations: ['category', 'variants', 'images', 'subscriptionPlans'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'variants', 'images', 'subscriptionPlans'],
    });
    if (!product) {
      throw new ExceptionReciclable('Product not found', HttpStatus.NOT_FOUND);
    }
    return product;
  }

  async update(id: number, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    if (updateProductDto.categoryId) {
      await this.categoriesService.findOne(updateProductDto.categoryId);
    }
    Object.assign(product, updateProductDto);
    return this.productRepository.save(product);
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
  }
}
