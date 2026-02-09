import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber } from 'class-validator';

export class CreateSubscriptionDto {
  @ApiProperty({ example: 1, description: 'Subscription plan ID' })
  @IsNumber()
  @IsNotEmpty()
  subscriptionPlanId: number;
}
