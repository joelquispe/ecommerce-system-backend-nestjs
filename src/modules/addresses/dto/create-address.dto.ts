import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({ example: 'United States' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  country: string;

  @ApiProperty({ example: 'New York' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: '123 Main St, Apt 4' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: '10001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  zipCode: string;
}
