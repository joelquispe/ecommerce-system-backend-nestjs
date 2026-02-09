import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { HttpStatus } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { RolesService } from '../roles/roles.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ExceptionReciclable } from '../../core/exceptions/exception-reciclable';
import { User } from '../users/entities/user.entity';

export interface AuthResponse {
  accessToken: string;
  user: Omit<User, 'password'>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new ExceptionReciclable(
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new ExceptionReciclable(
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const { password: _, ...userWithoutPassword } = user;
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: userWithoutPassword,
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    // Public registration restricted to USER role only (roleId 1)
    if (registerDto.roleId !== 1) {
      throw new ExceptionReciclable(
        'Public registration only allows USER role',
        HttpStatus.FORBIDDEN,
      );
    }
    const user = await this.usersService.create(registerDto);
    const fullUser = await this.usersService.findById(user.id);
    if (!fullUser) {
      throw new UnauthorizedException('Registration failed');
    }

    const payload = { sub: fullUser.id, email: fullUser.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user,
    };
  }

  async getRolesForRegistration(): Promise<{ id: number; name: string }[]> {
    const roles = await this.rolesService.findAll();
    return roles
      .filter((r) => r.name === 'USER')
      .map((r) => ({ id: r.id, name: r.name }));
  }

  async validateUser(userId: number): Promise<Omit<User, 'password'> | null> {
    const user = await this.usersService.findById(userId);
    if (!user) return null;
    const { password: _, ...result } = user;
    return result;
  }
}
