import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Product, ProductType } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { CategoriesService } from '../categories/categories.service';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly categoriesService: CategoriesService,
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

  async findAll(activeOnly = false): Promise<Product[]> {
    const where = activeOnly ? { isActive: true } : {};
    return this.productRepository.find({
      where,
      relations: ['category', 'variants', 'images'],
      order: { id: 'ASC' },
    });
  }

  async findByCategory(categoryId: number, activeOnly = false): Promise<Product[]> {
    const where: Record<string, unknown> = { categoryId };
    if (activeOnly) where.isActive = true;
    return this.productRepository.find({
      where,
      relations: ['category', 'variants', 'images'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'variants', 'images'],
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
