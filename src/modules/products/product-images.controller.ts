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
import { ProductImagesService } from './product-images.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('product-images')
@Controller('products/:productId/images')
export class ProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add image to product (Admin only)' })
  @ApiResponse({ status: 201, description: 'Image added successfully' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  create(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() createDto: CreateProductImageDto,
  ) {
    return this.productImagesService.create(productId, createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all images of a product (public)' })
  @ApiResponse({ status: 200, description: 'List of images' })
  findAll(@Param('productId', ParseIntPipe) productId: number) {
    return this.productImagesService.findAllByProduct(productId);
  }

  @Get(':imageId')
  @Public()
  @ApiOperation({ summary: 'Get image by ID (public)' })
  @ApiResponse({ status: 200, description: 'Image found' })
  @ApiResponse({ status: 404, description: 'Image not found' })
  findOne(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ) {
    return this.productImagesService.findOne(productId, imageId);
  }

  @Patch(':imageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update image (Admin only)' })
  @ApiResponse({ status: 200, description: 'Image updated successfully' })
  update(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Body() updateDto: UpdateProductImageDto,
  ) {
    return this.productImagesService.update(productId, imageId, updateDto);
  }

  @Delete(':imageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete image (Admin only)' })
  @ApiResponse({ status: 200, description: 'Image deleted successfully' })
  remove(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ) {
    return this.productImagesService.remove(productId, imageId);
  }
}
