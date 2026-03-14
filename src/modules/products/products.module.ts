import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductVariantsService } from './product-variants.service';
import { ProductImagesService } from './product-images.service';
import { ProductVariantsController } from './product-variants.controller';
import { ProductImagesController } from './product-images.controller';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { VariantAttributeValue } from './entities/variant-attribute-value.entity';
import { ProductImage } from './entities/product-image.entity';
import { SubscriptionPlan } from '../subscription-plans/entities/subscription-plan.entity';
import { CategoriesModule } from '../categories/categories.module';
import { AttributesModule } from '../attributes/attributes.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductVariant,
      VariantAttributeValue,
      ProductImage,
      SubscriptionPlan,
    ]),
    CategoriesModule,
    AttributesModule,
  ],
  controllers: [
    ProductsController,
    ProductVariantsController,
    ProductImagesController,
  ],
  providers: [ProductsService, ProductVariantsService, ProductImagesService],
  exports: [ProductsService, ProductVariantsService, ProductImagesService],
})
export class ProductsModule {}
