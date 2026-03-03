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
import { B2cProductsService } from './b2c-products.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { ProductStatus } from '../entities/b2c-product.entity';

@Controller('b2c/products')
export class B2cProductsController {
  constructor(private readonly productsService: B2cProductsService) {}

  @Get()
  async findAll(
    @Query('leaderId') leaderId?: string,
    @Query('status') status?: ProductStatus,
  ) {
    return this.productsService.findAll({ leaderId, status });
  }

  @Get('active')
  async findActive() {
    return this.productsService.findActive();
  }

  @Get('nearby')
  async findNearby(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
    @Query('radius') radius?: string,
  ) {
    return this.productsService.findNearby(
      parseFloat(latitude),
      parseFloat(longitude),
      radius ? parseFloat(radius) : 5,
    );
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getMyProducts(@Request() req: any) {
    return this.productsService.findByLeader(req.user.id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async create(@Request() req: any, @Body() data: any) {
    return this.productsService.create(req.user.id, data);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async update(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: any,
  ) {
    return this.productsService.update(id, req.user.id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.productsService.delete(id, req.user.id);
  }

  @Post(':id/price-tiers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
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
