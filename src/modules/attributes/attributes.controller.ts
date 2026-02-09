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
import { AttributesService } from './attributes.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { CreateAttributeValueDto } from './dto/create-attribute-value.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('attributes')
@Controller('attributes')
export class AttributesController {
  constructor(private readonly attributesService: AttributesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create attribute with optional values (Admin only)' })
  @ApiResponse({ status: 201, description: 'Attribute created successfully' })
  create(@Body() createAttributeDto: CreateAttributeDto) {
    return this.attributesService.create(createAttributeDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all attributes with values (public)' })
  @ApiResponse({ status: 200, description: 'List of attributes' })
  findAll() {
    return this.attributesService.findAll();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get attribute by ID (public)' })
  @ApiResponse({ status: 200, description: 'Attribute found' })
  @ApiResponse({ status: 404, description: 'Attribute not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update attribute (Admin only)' })
  @ApiResponse({ status: 200, description: 'Attribute updated successfully' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAttributeDto: UpdateAttributeDto,
  ) {
    return this.attributesService.update(id, updateAttributeDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete attribute (Admin only)' })
  @ApiResponse({ status: 200, description: 'Attribute deleted successfully' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.remove(id);
  }

  @Post(':id/values')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add value to attribute (Admin only)' })
  @ApiResponse({ status: 201, description: 'Value added successfully' })
  addValue(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateAttributeValueDto,
  ) {
    return this.attributesService.addValue(id, dto);
  }

  @Delete(':id/values/:valueId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove value from attribute (Admin only)' })
  @ApiResponse({ status: 200, description: 'Value removed successfully' })
  removeValue(
    @Param('id', ParseIntPipe) attributeId: number,
    @Param('valueId', ParseIntPipe) valueId: number,
  ) {
    return this.attributesService.removeValue(attributeId, valueId);
  }
}
