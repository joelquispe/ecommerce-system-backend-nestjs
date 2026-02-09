import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { ProductImage } from './entities/product-image.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { ProductsService } from './products.service';

@Injectable()
export class ProductImagesService {
  constructor(
    @InjectRepository(ProductImage)
    private readonly imageRepository: Repository<ProductImage>,
    private readonly productsService: ProductsService,
  ) {}

  async create(
    productId: number,
    createDto: CreateProductImageDto,
  ): Promise<ProductImage> {
    await this.productsService.findOne(productId);
    const image = this.imageRepository.create({
      productId,
      url: createDto.url,
      isMain: createDto.isMain ?? false,
    });
    const saved = await this.imageRepository.save(image);
    if (saved.isMain) {
      await this.imageRepository
        .createQueryBuilder()
        .update(ProductImage)
        .set({ isMain: false })
        .where('product_id = :productId', { productId })
        .andWhere('id != :id', { id: saved.id })
        .execute();
    }
    return this.findOne(productId, saved.id);
  }

  async findAllByProduct(productId: number): Promise<ProductImage[]> {
    await this.productsService.findOne(productId);
    return this.imageRepository.find({
      where: { productId },
      order: { isMain: 'DESC', id: 'ASC' },
    });
  }

  async findOne(productId: number, imageId: number): Promise<ProductImage> {
    await this.productsService.findOne(productId);
    const image = await this.imageRepository.findOne({
      where: { id: imageId, productId },
    });
    if (!image) {
      throw new ExceptionReciclable('Product image not found', HttpStatus.NOT_FOUND);
    }
    return image;
  }

  async update(
    productId: number,
    imageId: number,
    updateDto: UpdateProductImageDto,
  ): Promise<ProductImage> {
    const image = await this.findOne(productId, imageId);
    Object.assign(image, updateDto);
    const saved = await this.imageRepository.save(image);
    if (saved.isMain) {
      await this.imageRepository
        .createQueryBuilder()
        .update(ProductImage)
        .set({ isMain: false })
        .where('product_id = :productId AND id != :id', {
          productId,
          id: imageId,
        })
        .execute();
      await this.imageRepository.update({ id: imageId }, { isMain: true });
    }
    return this.findOne(productId, imageId);
  }

  async remove(productId: number, imageId: number): Promise<void> {
    const image = await this.findOne(productId, imageId);
    await this.imageRepository.remove(image);
  }
}
