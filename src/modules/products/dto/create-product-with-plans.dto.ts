import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductType } from '../entities/product.entity';
import { SubscriptionInterval } from '../../subscription-plans/entities/subscription-plan.entity';

export class CreateSubscriptionPlanItemDto {
  @ApiProperty({ example: 'Premium Monthly' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 9.99 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ enum: SubscriptionInterval })
  @IsEnum(SubscriptionInterval)
  interval: SubscriptionInterval;

  @ApiProperty({ example: 1, description: 'Duration in months' })
  @IsInt()
  @Min(1)
  duration: number;
}

export class CreateProductWithPlansDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  categoryId: number;

  @ApiProperty({ example: 'Streaming Premium' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'Monthly streaming subscription' })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    type: [CreateSubscriptionPlanItemDto],
    description: 'Subscription plans to create',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSubscriptionPlanItemDto)
  plans: CreateSubscriptionPlanItemDto[];
}
