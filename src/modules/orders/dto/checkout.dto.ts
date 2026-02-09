import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CheckoutDto {
  @ApiProperty({ example: 1, description: 'Shipping address ID' })
  @IsInt()
  @IsNotEmpty()
  addressId: number;

  @ApiPropertyOptional({ example: 'SUMMER20', description: 'Coupon code' })
  @IsOptional()
  @IsString()
  couponCode?: string;
}
