import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, Min } from 'class-validator';

export class ValidateCouponDto {
  @ApiProperty({ example: 'SUMMER20' })
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ example: 100, description: 'Cart/subtotal amount for discount calculation' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  subtotal?: number;
}
