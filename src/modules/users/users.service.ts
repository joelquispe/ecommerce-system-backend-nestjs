import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { HttpStatus } from '@nestjs/common';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { RolesService } from '../roles/roles.service';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly rolesService: RolesService,
  ) {}

  async onModuleInit(): Promise<void> {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) return;

    const adminRole = await this.rolesService.findByName('ADMIN');
    if (!adminRole) return;

    const existingAdmin = await this.userRepository.findOne({
      where: { roleId: adminRole.id },
    });
    if (existingAdmin) return;

    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await this.userRepository.save(
      this.userRepository.create({
        name: 'Administrator',
        email: adminEmail,
        password: hashedPassword,
        roleId: adminRole.id,
      }),
    );
  }

  async create(createUserDto: CreateUserDto): Promise<Omit<User, 'password'>> {
    const existing = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existing) {
      throw new ExceptionReciclable(
        'Email already registered',
        HttpStatus.CONFLICT,
      );
    }

    await this.rolesService.findOne(createUserDto.roleId);

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });
    const saved = await this.userRepository.save(user);
    const { password: _, ...result } = saved;
    return result;
  }

  async findAll(): Promise<Omit<User, 'password'>[]> {
    const users = await this.userRepository.find({
      relations: ['role'],
      order: { id: 'ASC' },
    });
    return users.map(({ password: _, ...u }) => u);
  }

  async findOne(id: number): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });
    if (!user) {
      throw new ExceptionReciclable('User not found', HttpStatus.NOT_FOUND);
    }
    const { password: _, ...result } = user;
    return result;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['role'],
    });
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto,
  ): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });
    if (!user) {
      throw new ExceptionReciclable('User not found', HttpStatus.NOT_FOUND);
    }

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existing = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (existing) {
        throw new ExceptionReciclable(
          'Email already registered',
          HttpStatus.CONFLICT,
        );
      }
    }

    if (updateUserDto.roleId) {
      await this.rolesService.findOne(updateUserDto.roleId);
    }

    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    Object.assign(user, updateUserDto);
    const saved = await this.userRepository.save(user);
    const { password: _, ...result } = saved;
    return result;
  }

  async remove(id: number): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new ExceptionReciclable('User not found', HttpStatus.NOT_FOUND);
    }
    await this.userRepository.remove(user);
  }
}
