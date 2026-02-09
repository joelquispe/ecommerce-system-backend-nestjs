import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { Address } from './entities/address.entity';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address)
    private readonly addressRepository: Repository<Address>,
  ) {}

  async create(
    createAddressDto: CreateAddressDto,
    userId: number,
  ): Promise<Address> {
    const address = this.addressRepository.create({
      ...createAddressDto,
      userId,
    });
    return this.addressRepository.save(address);
  }

  async findAllByUser(userId: number): Promise<Address[]> {
    return this.addressRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Address> {
    const address = await this.addressRepository.findOne({
      where: { id, userId },
    });
    if (!address) {
      throw new ExceptionReciclable('Address not found', HttpStatus.NOT_FOUND);
    }
    return address;
  }

  async findOneForAdmin(id: number): Promise<Address> {
    const address = await this.addressRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!address) {
      throw new ExceptionReciclable('Address not found', HttpStatus.NOT_FOUND);
    }
    return address;
  }

  async update(
    id: number,
    updateAddressDto: UpdateAddressDto,
    userId: number,
  ): Promise<Address> {
    const address = await this.findOne(id, userId);
    Object.assign(address, updateAddressDto);
    return this.addressRepository.save(address);
  }

  async remove(id: number, userId: number): Promise<void> {
    const address = await this.findOne(id, userId);
    await this.addressRepository.remove(address);
  }
}
