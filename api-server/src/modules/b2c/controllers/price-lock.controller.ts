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
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PriceLockService } from '../services/price-lock.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { B2cOrdersService } from '../orders/b2c-orders.service';

@Controller('b2c/price-locks')
export class PriceLockController {
  constructor(
    private readonly priceLockService: PriceLockService,
    private readonly ordersService: B2cOrdersService,
  ) {}

  /**
   * 創建價格鎖定
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async createPriceLock(
    @Request() req: any,
    @Body()
    data: {
      orderId: string;
      lockDurationMinutes?: number;
    },
  ) {
    // 檢查訂單是否屬於該用戶
    const order = await this.ordersService.findOne(data.orderId);
    if (order.consumerId !== req.user.id) {
      throw new ForbiddenException(
        'You can only create price locks for your own orders',
      );
    }

    // 檢查訂單狀態
    if (order.status !== 'pending') {
      throw new BadRequestException('Only pending orders can have price locks');
    }

    return this.priceLockService.createPriceLock(
      data.orderId,
      order.productId,
      order.quantity,
      data.lockDurationMinutes || 30,
    );
  }

  /**
   * 獲取訂單的價格鎖定
   */
  @Get('order/:orderId')
  @UseGuards(JwtAuthGuard)
  async getOrderPriceLock(
    @Param('orderId') orderId: string,
    @Request() req: any,
  ) {
    // 檢查訂單權限
    const order = await this.ordersService.findOne(orderId);

    if (
      req.user.role === UserRole.CONSUMER &&
      order.consumerId !== req.user.id
    ) {
      throw new ForbiddenException('You can only view your own orders');
    }

    if (req.user.role === UserRole.LEADER && order.leaderId !== req.user.id) {
      throw new ForbiddenException('You can only view your own orders');
    }

    return this.priceLockService.getOrderPriceLock(orderId);
  }

  /**
   * 驗證價格鎖定是否有效
   */
  @Get(':id/validate')
  @UseGuards(JwtAuthGuard)
  async validatePriceLock(@Param('id') id: string, @Request() req: any) {
    const isValid = await this.priceLockService.validatePriceLock(id);
    return { isValid };
  }

  /**
   * 延長價格鎖定時間
   */
  @Put(':id/extend')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async extendPriceLock(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: { additionalMinutes: number },
  ) {
    // 檢查價格鎖定是否屬於該用戶的訂單
    const priceLock = await this.priceLockService.getOrderPriceLockByLockId(id);
    if (!priceLock) {
      throw new BadRequestException('Price lock not found');
    }

    const order = await this.ordersService.findOne(priceLock.orderId);
    if (order.consumerId !== req.user.id) {
      throw new ForbiddenException(
        'You can only extend price locks for your own orders',
      );
    }

    return this.priceLockService.extendPriceLock(id, data.additionalMinutes);
  }

  /**
   * 清理過期的價格鎖定（管理員功能）
   */
  @Delete('cleanup-expired')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async cleanupExpiredPriceLocks() {
    const cleanedCount = await this.priceLockService.cleanupExpiredPriceLocks();
    return {
      cleanedCount,
      message: `Cleaned up ${cleanedCount} expired price locks`,
    };
  }

  /**
   * 獲取價格鎖定統計信息
   */
  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async getPriceLockStats() {
    // 實現統計邏輯
    return {
      total: 0,
      active: 0,
      expired: 0,
      averageDuration: 0,
    };
  }
}
