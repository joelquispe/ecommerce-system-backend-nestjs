import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ProductVariantsService } from './product-variants.service';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('product-variants')
@Controller('products/:productId/variants')
export class ProductVariantsController {
  constructor(private readonly productVariantsService: ProductVariantsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create variant for product (Admin only)' })
  @ApiResponse({ status: 201, description: 'Variant created successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @ApiResponse({ status: 409, description: 'SKU already exists' })
  create(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() createDto: CreateProductVariantDto,
  ) {
    return this.productVariantsService.create(productId, createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all variants of a product (public)' })
  @ApiResponse({ status: 200, description: 'List of variants' })
  findAll(@Param('productId', ParseIntPipe) productId: number) {
    return this.productVariantsService.findAllByProduct(productId);
  }

  @Get(':variantId')
  @Public()
  @ApiOperation({ summary: 'Get variant by ID (public)' })
  @ApiResponse({ status: 200, description: 'Variant found' })
  @ApiResponse({ status: 404, description: 'Variant not found' })
  findOne(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
  ) {
    return this.productVariantsService.findOne(productId, variantId);
  }

  @Patch(':variantId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update variant (Admin only)' })
  @ApiResponse({ status: 200, description: 'Variant updated successfully' })
  update(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
    @Body() updateDto: UpdateProductVariantDto,
  ) {
    return this.productVariantsService.update(productId, variantId, updateDto);
  }

  @Delete(':variantId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete variant (Admin only)' })
  @ApiResponse({ status: 200, description: 'Variant deleted successfully' })
  remove(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('variantId', ParseIntPipe) variantId: number,
  ) {
    return this.productVariantsService.remove(productId, variantId);
  }
}
