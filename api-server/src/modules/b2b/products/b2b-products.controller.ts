import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { B2bProductsService } from './b2b-products.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';

@Controller('b2b/products')
export class B2bProductsController {
  constructor(private readonly productsService: B2bProductsService) {}

  @Get()
  async findAll(@Query('supplierId') supplierId?: string) {
    return this.productsService.findAll(supplierId);
  }

  @Get('active')
  async findActive() {
    return this.productsService.findActive();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async create(@Request() req: any, @Body() data: any) {
    return this.productsService.create(req.user.id, data);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async update(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: any,
  ) {
    return this.productsService.update(id, req.user.id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.productsService.delete(id, req.user.id);
  }

  @Post(':id/price-tiers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async addPriceTier(
    @Param('id') id: string,
    @Body() data: { minQuantity: number; tierPrice: number },
  ) {
    return this.productsService.addPriceTier(
      id,
      data.minQuantity,
      data.tierPrice,
    );
  }

  @Get(':id/price-tiers')
  async getPriceTiers(@Param('id') id: string) {
    return this.productsService.getPriceTiers(id);
  }
}
