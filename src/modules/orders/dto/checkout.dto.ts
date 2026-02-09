import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty } from 'class-validator';

export class CheckoutDto {
  @ApiProperty({ example: 1, description: 'Shipping address ID' })
  @IsInt()
  @IsNotEmpty()
  addressId: number;
}
