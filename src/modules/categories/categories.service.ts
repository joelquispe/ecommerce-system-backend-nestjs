import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: CreateCategoryDto): Promise<Category> {
    const existing = await this.categoryRepository.findOne({
      where: { slug: createCategoryDto.slug },
    });
    if (existing) {
      throw new ExceptionReciclable(
        `Category with slug '${createCategoryDto.slug}' already exists`,
        HttpStatus.CONFLICT,
      );
    }
    if (createCategoryDto.parentId) {
      await this.findOne(createCategoryDto.parentId);
    }
    const category = this.categoryRepository.create(createCategoryDto);
    return this.categoryRepository.save(category);
  }

  async findAll(): Promise<Category[]> {
    return this.categoryRepository.find({
      relations: ['parent', 'children'],
      order: { id: 'ASC' },
    });
  }

  async findRoots(): Promise<Category[]> {
    return this.categoryRepository.find({
      where: { parentId: IsNull() },
      relations: ['children'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });
    if (!category) {
      throw new ExceptionReciclable('Category not found', HttpStatus.NOT_FOUND);
    }
    return category;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    return this.categoryRepository.findOne({
      where: { slug },
      relations: ['parent', 'children'],
    });
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    if (updateCategoryDto.slug && updateCategoryDto.slug !== category.slug) {
      const existing = await this.categoryRepository.findOne({
        where: { slug: updateCategoryDto.slug },
      });
      if (existing) {
        throw new ExceptionReciclable(
          `Category with slug '${updateCategoryDto.slug}' already exists`,
          HttpStatus.CONFLICT,
        );
      }
    }
    if (updateCategoryDto.parentId !== undefined) {
      if (updateCategoryDto.parentId !== null) {
        if (updateCategoryDto.parentId === id) {
          throw new ExceptionReciclable(
            'Category cannot be its own parent',
            HttpStatus.BAD_REQUEST,
          );
        }
        await this.findOne(updateCategoryDto.parentId);
      }
    }
    Object.assign(category, updateCategoryDto);
    return this.categoryRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    await this.categoryRepository.remove(category);
  }
}
