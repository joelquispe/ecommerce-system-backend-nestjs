import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { ProductVariantsService } from '../products/product-variants.service';

@Injectable()
export class CartsService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    private readonly productVariantsService: ProductVariantsService,
  ) {}

  async getOrCreateCart(userId: number): Promise<Cart> {
    let cart = await this.cartRepository.findOne({
      where: { userId },
      relations: ['items', 'items.productVariant', 'items.productVariant.product'],
    });
    if (!cart) {
      cart = this.cartRepository.create({ userId });
      cart = await this.cartRepository.save(cart);
      cart.items = [];
    }
    return cart;
  }

  async addItem(userId: number, dto: AddCartItemDto): Promise<Cart> {
    const variant = await this.productVariantsService.findVariantById(
      dto.productVariantId,
    );
    if (variant.stock < dto.quantity) {
      throw new ExceptionReciclable(
        `Insufficient stock. Available: ${variant.stock}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const cart = await this.getOrCreateCart(userId);
    const existing = cart.items?.find(
      (i) => i.productVariantId === dto.productVariantId,
    );
    if (existing) {
      existing.quantity += dto.quantity;
      await this.cartItemRepository.save(existing);
    } else {
      const item = this.cartItemRepository.create({
        cartId: cart.id,
        productVariantId: dto.productVariantId,
        quantity: dto.quantity,
      });
      await this.cartItemRepository.save(item);
    }
    return this.getOrCreateCart(userId);
  }

  async updateItem(
    userId: number,
    itemId: number,
    dto: UpdateCartItemDto,
  ): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items?.find((i) => i.id === itemId);
    if (!item) {
      throw new ExceptionReciclable('Cart item not found', HttpStatus.NOT_FOUND);
    }
    if (dto.quantity === 0) {
      await this.cartItemRepository.remove(item);
      return this.getOrCreateCart(userId);
    }
    const variant = await this.productVariantsService.findVariantById(
      item.productVariantId,
    );
    if (variant && variant.stock < dto.quantity) {
      throw new ExceptionReciclable(
        `Insufficient stock. Available: ${variant.stock}`,
        HttpStatus.BAD_REQUEST,
      );
    }
    item.quantity = dto.quantity;
    await this.cartItemRepository.save(item);
    return this.getOrCreateCart(userId);
  }

  async removeItem(userId: number, itemId: number): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items?.find((i) => i.id === itemId);
    if (!item) {
      throw new ExceptionReciclable('Cart item not found', HttpStatus.NOT_FOUND);
    }
    await this.cartItemRepository.remove(item);
    return this.getOrCreateCart(userId);
  }

  async clearCart(userId: number): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    if (cart.items?.length) {
      await this.cartItemRepository.delete({ cartId: cart.id });
    }
    return this.getOrCreateCart(userId);
  }
}
