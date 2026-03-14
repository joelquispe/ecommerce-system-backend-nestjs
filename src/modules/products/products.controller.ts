import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductWithVariantsDto } from './dto/create-product-with-variants.dto';
import { CreateProductWithPlansDto } from './dto/create-product-with-plans.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Create product (Admin only). Use type query: SIMPLE, VARIANT, SUBSCRIPTION',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['SIMPLE', 'VARIANT', 'SUBSCRIPTION'],
    description:
      'SIMPLE=basic product, VARIANT=product+variants, SUBSCRIPTION=product+plans',
  })
  @ApiResponse({ status: 201, description: 'Product created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 409, description: 'SKU already exists' })
  create(
    @Body()
    body:
      | CreateProductDto
      | CreateProductWithVariantsDto
      | CreateProductWithPlansDto,
    @Query('type') type?: string,
  ) {
    const normalizedType = type?.toUpperCase();
    if (normalizedType === 'VARIANT') {
      return this.productsService.createWithVariants(
        body as CreateProductWithVariantsDto,
      );
    }
    if (normalizedType === 'SUBSCRIPTION') {
      return this.productsService.createWithPlans(
        body as CreateProductWithPlansDto,
      );
    }
    return this.productsService.create(body as CreateProductDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all products (public)' })
  @ApiQuery({ name: 'activeOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of products' })
  findAll(
    @Query('activeOnly') activeOnly?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    const onlyActive = activeOnly === 'true';
    if (categoryId) {
      return this.productsService.findByCategory(
        parseInt(categoryId, 10),
        onlyActive,
      );
    }
    return this.productsService.findAll(onlyActive);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get product by ID (public)' })
  @ApiResponse({ status: 200, description: 'Product found' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update product (Admin only)' })
  @ApiResponse({ status: 200, description: 'Product updated successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete product (Admin only)' })
  @ApiResponse({ status: 200, description: 'Product deleted successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.remove(id);
  }
}
