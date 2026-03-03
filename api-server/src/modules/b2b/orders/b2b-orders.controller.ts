import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { B2bOrdersService } from './b2b-orders.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { B2bOrderStatus } from '../entities/b2b-order.entity';

@Controller('b2b/orders')
export class B2bOrdersController {
  constructor(private readonly ordersService: B2bOrdersService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Request() req: any, @Query('status') status?: B2bOrderStatus) {
    const filters: any = {};

    if (req.user.role === UserRole.SUPPLIER) {
      filters.supplierId = req.user.id;
    } else if (req.user.role === UserRole.LEADER) {
      filters.leaderId = req.user.id;
    }

    if (status) {
      filters.status = status;
    }

    return this.ordersService.findAll(filters);
  }

  @Get('my-orders')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getMyOrders(@Request() req: any) {
    return this.ordersService.findByLeader(req.user.id);
  }

  @Get('supplier-orders')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPPLIER)
  async getSupplierOrders(@Request() req: any) {
    return this.ordersService.findBySupplier(req.user.id);
  }

  @Get('supplier-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPPLIER)
  async getSupplierStats(@Request() req: any) {
    return this.ordersService.getSupplierStats(req.user.id);
  }

  @Get('leader-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getLeaderStats(@Request() req: any) {
    return this.ordersService.getLeaderStats(req.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Request() req: any) {
    const order = await this.ordersService.findOne(id);

    if (
      req.user.role === UserRole.SUPPLIER &&
      order.supplierId !== req.user.id
    ) {
      throw new ForbiddenException('Access denied');
    }
    if (req.user.role === UserRole.LEADER && order.leaderId !== req.user.id) {
      throw new ForbiddenException('Access denied');
    }

    return order;
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async create(
    @Request() req: any,
    @Body() data: { productId: string; quantity: number },
  ) {
    return this.ordersService.create(req.user.id, data);
  }

  @Put(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async confirm(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.confirm(id, req.user.id);
  }

  @Put(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPPLIER)
  async complete(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.complete(id, req.user.id);
  }

  @Put(':id/cancel')
  @UseGuards(JwtAuthGuard)
  async cancel(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.cancel(id, req.user.id, req.user.role);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: { status: B2bOrderStatus },
  ) {
    return this.ordersService.updateStatus(
      id,
      req.user.id,
      req.user.role,
      data.status,
    );
  }
}
