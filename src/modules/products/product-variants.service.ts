import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { ProductVariant } from './entities/product-variant.entity';
import { VariantAttributeValue } from './entities/variant-attribute-value.entity';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { ProductsService } from './products.service';
import { AttributesService } from '../attributes/attributes.service';

@Injectable()
export class ProductVariantsService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(VariantAttributeValue)
    private readonly vavRepository: Repository<VariantAttributeValue>,
    private readonly productsService: ProductsService,
    private readonly attributesService: AttributesService,
  ) {}

  async create(
    productId: number,
    createDto: CreateProductVariantDto,
  ): Promise<ProductVariant> {
    const product = await this.productsService.findOne(productId);
    const existingSku = await this.variantRepository.findOne({
      where: { sku: createDto.sku },
    });
    if (existingSku) {
      throw new ExceptionReciclable(
        `SKU '${createDto.sku}' already exists`,
        HttpStatus.CONFLICT,
      );
    }
    const variant = this.variantRepository.create({
      productId,
      sku: createDto.sku,
      price: createDto.price,
      stock: createDto.stock ?? 0,
      imageUrl: createDto.imageUrl ?? null,
    });
    const saved = await this.variantRepository.save(variant);
    if (createDto.attributeValueIds?.length) {
      for (const avId of createDto.attributeValueIds) {
        await this.attributesService.findValueById(avId);
        const vav = this.vavRepository.create({
          productVariantId: saved.id,
          attributeValueId: avId,
        });
        await this.vavRepository.save(vav);
      }
    }
    return this.findOne(productId, saved.id);
  }

  async findAllByProduct(productId: number): Promise<ProductVariant[]> {
    await this.productsService.findOne(productId);
    return this.variantRepository.find({
      where: { productId },
      relations: ['variantAttributeValues', 'variantAttributeValues.attributeValue', 'variantAttributeValues.attributeValue.attribute'],
      order: { id: 'ASC' },
    });
  }

  async findOne(productId: number, variantId: number): Promise<ProductVariant> {
    await this.productsService.findOne(productId);
    const variant = await this.variantRepository.findOne({
      where: { id: variantId, productId },
      relations: ['variantAttributeValues', 'variantAttributeValues.attributeValue', 'variantAttributeValues.attributeValue.attribute'],
    });
    if (!variant) {
      throw new ExceptionReciclable('Product variant not found', HttpStatus.NOT_FOUND);
    }
    return variant;
  }

  async updateStock(variantId: number, delta: number): Promise<ProductVariant> {
    const variant = await this.findVariantById(variantId);
    variant.stock = Math.max(0, variant.stock + delta);
    return this.variantRepository.save(variant);
  }

  async findVariantById(id: number): Promise<ProductVariant> {
    const variant = await this.variantRepository.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!variant) {
      throw new ExceptionReciclable(
        'Product variant not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return variant;
  }

  async findBySku(sku: string): Promise<ProductVariant | null> {
    return this.variantRepository.findOne({
      where: { sku },
      relations: ['product', 'variantAttributeValues', 'variantAttributeValues.attributeValue', 'variantAttributeValues.attributeValue.attribute'],
    });
  }

  async update(
    productId: number,
    variantId: number,
    updateDto: UpdateProductVariantDto,
  ): Promise<ProductVariant> {
    const variant = await this.findOne(productId, variantId);
    if (updateDto.sku && updateDto.sku !== variant.sku) {
      const existing = await this.variantRepository.findOne({
        where: { sku: updateDto.sku },
      });
      if (existing) {
        throw new ExceptionReciclable(
          `SKU '${updateDto.sku}' already exists`,
          HttpStatus.CONFLICT,
        );
      }
    }
    Object.assign(variant, {
      ...updateDto,
      attributeValueIds: undefined,
    });
    await this.variantRepository.save(variant);
    if (updateDto.attributeValueIds !== undefined) {
      await this.vavRepository.delete({ productVariantId: variantId });
      for (const avId of updateDto.attributeValueIds) {
        const vav = this.vavRepository.create({
          productVariantId: variantId,
          attributeValueId: avId,
        });
        await this.vavRepository.save(vav);
      }
    }
    return this.findOne(productId, variantId);
  }

  async remove(productId: number, variantId: number): Promise<void> {
    const variant = await this.findOne(productId, variantId);
    await this.variantRepository.remove(variant);
  }
}
