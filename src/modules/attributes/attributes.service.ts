import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Attribute } from './entities/attribute.entity';
import { AttributeValue } from './entities/attribute-value.entity';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { CreateAttributeValueDto } from './dto/create-attribute-value.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';

@Injectable()
export class AttributesService {
  constructor(
    @InjectRepository(Attribute)
    private readonly attributeRepository: Repository<Attribute>,
    @InjectRepository(AttributeValue)
    private readonly attributeValueRepository: Repository<AttributeValue>,
  ) {}

  async create(createAttributeDto: CreateAttributeDto): Promise<Attribute> {
    const attribute = this.attributeRepository.create({
      name: createAttributeDto.name,
    });
    const saved = await this.attributeRepository.save(attribute);
    if (createAttributeDto.values?.length) {
      for (const v of createAttributeDto.values) {
        const av = this.attributeValueRepository.create({
          attributeId: saved.id,
          value: v,
        });
        await this.attributeValueRepository.save(av);
      }
      return this.findOne(saved.id);
    }
    return saved;
  }

  async findAll(): Promise<Attribute[]> {
    return this.attributeRepository.find({
      relations: ['values'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Attribute> {
    const attribute = await this.attributeRepository.findOne({
      where: { id },
      relations: ['values'],
    });
    if (!attribute) {
      throw new ExceptionReciclable('Attribute not found', HttpStatus.NOT_FOUND);
    }
    return attribute;
  }

  async update(id: number, updateAttributeDto: UpdateAttributeDto): Promise<Attribute> {
    const attribute = await this.findOne(id);
    if (updateAttributeDto.name) {
      attribute.name = updateAttributeDto.name;
      await this.attributeRepository.save(attribute);
    }
    if (updateAttributeDto.values !== undefined) {
      await this.attributeValueRepository.delete({ attributeId: id });
      for (const v of updateAttributeDto.values) {
        const av = this.attributeValueRepository.create({
          attributeId: id,
          value: v,
        });
        await this.attributeValueRepository.save(av);
      }
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const attribute = await this.findOne(id);
    await this.attributeRepository.remove(attribute);
  }

  async addValue(attributeId: number, dto: CreateAttributeValueDto): Promise<AttributeValue> {
    await this.findOne(attributeId);
    const existing = await this.attributeValueRepository.findOne({
      where: { attributeId, value: dto.value },
    });
    if (existing) {
      throw new ExceptionReciclable(
        `Value '${dto.value}' already exists for this attribute`,
        HttpStatus.CONFLICT,
      );
    }
    const av = this.attributeValueRepository.create({
      attributeId,
      value: dto.value,
    });
    return this.attributeValueRepository.save(av);
  }

  async findValueById(id: number): Promise<AttributeValue> {
    const av = await this.attributeValueRepository.findOne({
      where: { id },
      relations: ['attribute'],
    });
    if (!av) {
      throw new ExceptionReciclable('Attribute value not found', HttpStatus.NOT_FOUND);
    }
    return av;
  }

  async removeValue(attributeId: number, valueId: number): Promise<void> {
    await this.findOne(attributeId);
    const av = await this.attributeValueRepository.findOne({
      where: { id: valueId, attributeId },
    });
    if (!av) {
      throw new ExceptionReciclable('Attribute value not found', HttpStatus.NOT_FOUND);
    }
    await this.attributeValueRepository.remove(av);
  }
}
