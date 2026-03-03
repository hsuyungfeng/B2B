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
  BadRequestException,
  Delete,
} from '@nestjs/common';
import { B2cOrdersService } from './b2c-orders.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { B2cOrderStatus, PaymentStatus } from '../entities/b2c-order.entity';
import { CancellationService } from '../services/cancellation.service';
import { CancellationRequestType } from '../entities/cancellation-request.entity';

@Controller('b2c/orders')
export class B2cOrdersController {
  constructor(
    private readonly ordersService: B2cOrdersService,
    private readonly cancellationService: CancellationService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Request() req: any, @Query('status') status?: B2cOrderStatus) {
    const filters: any = {};

    if (req.user.role === UserRole.CONSUMER) {
      filters.consumerId = req.user.id;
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
  @Roles(UserRole.CONSUMER)
  async getMyOrders(@Request() req: any) {
    return this.ordersService.findByConsumer(req.user.id);
  }

  @Get('leader-orders')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getLeaderOrders(@Request() req: any) {
    return this.ordersService.findByLeader(req.user.id);
  }

  @Get('leader-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getLeaderStats(@Request() req: any) {
    return this.ordersService.getLeaderStats(req.user.id);
  }

  @Get('consumer-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async getConsumerStats(@Request() req: any) {
    return this.ordersService.getConsumerStats(req.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Request() req: any) {
    const order = await this.ordersService.findOne(id);

    if (
      req.user.role === UserRole.CONSUMER &&
      order.consumerId !== req.user.id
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
  @Roles(UserRole.CONSUMER)
  async create(
    @Request() req: any,
    @Body()
    data: { productId: string; quantity: number; pickupPointId?: string },
  ) {
    return this.ordersService.create(req.user.id, data);
  }

  @Put(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async confirm(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.confirm(id, req.user.id);
  }

  @Put(':id/ship')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async ship(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.ship(id, req.user.id);
  }

  @Put(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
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
    @Body() data: { status: B2cOrderStatus },
  ) {
    return this.ordersService.updateStatus(
      id,
      req.user.id,
      req.user.role,
      data.status,
    );
  }

  @Put(':id/payment')
  @UseGuards(JwtAuthGuard)
  async updatePayment(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: { paymentStatus: PaymentStatus },
  ) {
    return this.ordersService.updatePaymentStatus(
      id,
      req.user.id,
      req.user.role,
      data.paymentStatus,
    );
  }

  /**
   * 即時下單（無購物車直接下單）
   */
  @Post('instant')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async createInstantOrder(
    @Request() req: any,
    @Body()
    data: {
      productId: string;
      quantity: number;
      pickupPointId?: string;
      autoCreatePriceLock?: boolean;
    },
  ) {
    return this.ordersService.createInstantOrder(req.user.id, data);
  }

  /**
   * 檢查訂單是否可撤銷
   */
  @Get(':id/can-cancel')
  @UseGuards(JwtAuthGuard)
  async canCancelOrder(@Param('id') id: string, @Request() req: any) {
    const canCancel = await this.ordersService.canCancelOrder(id, req.user.id);
    return { canCancel };
  }

  /**
   * 自動撤銷訂單（1小時內）
   */
  @Delete(':id/auto-cancel')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async autoCancelOrder(@Param('id') id: string, @Request() req: any) {
    return this.ordersService.autoCancelOrder(id, req.user.id);
  }

  /**
   * 獲取訂單即時狀態信息
   */
  @Get(':id/real-time-status')
  @UseGuards(JwtAuthGuard)
  async getOrderRealTimeStatus(@Param('id') id: string, @Request() req: any) {
    const order = await this.ordersService.findOne(id);

    // 檢查權限
    if (
      req.user.role === UserRole.CONSUMER &&
      order.consumerId !== req.user.id
    ) {
      throw new ForbiddenException('You can only view your own orders');
    }

    if (req.user.role === UserRole.LEADER && order.leaderId !== req.user.id) {
      throw new ForbiddenException('You can only view your own orders');
    }

    return this.ordersService.getOrderRealTimeStatus(id);
  }

  /**
   * 創建手動撤銷申請（超過1小時）
   */
  @Post(':id/cancellation-request')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.CONSUMER)
  async createCancellationRequest(
    @Param('id') id: string,
    @Request() req: any,
    @Body()
    data: {
      reason?: string;
      proofDocuments?: string[];
    },
  ) {
    // 檢查是否可創建手動申請
    const { canCreate, reason } =
      await this.cancellationService.canCreateManualCancellationRequest(
        id,
        req.user.id,
      );

    if (!canCreate) {
      throw new BadRequestException(
        reason || 'Cannot create cancellation request',
      );
    }

    return this.cancellationService.createCancellationRequest({
      orderId: id,
      userId: req.user.id,
      requestType: CancellationRequestType.MANUAL,
      reason: data.reason,
      proofDocuments: data.proofDocuments,
    });
  }

  /**
   * 獲取訂單的撤銷申請
   */
  @Get(':id/cancellation-request')
  @UseGuards(JwtAuthGuard)
  async getCancellationRequest(@Param('id') id: string, @Request() req: any) {
    const order = await this.ordersService.findOne(id);

    // 檢查權限
    if (
      req.user.role === UserRole.CONSUMER &&
      order.consumerId !== req.user.id
    ) {
      throw new ForbiddenException('You can only view your own orders');
    }

    if (req.user.role === UserRole.LEADER && order.leaderId !== req.user.id) {
      throw new ForbiddenException('You can only view your own orders');
    }

    return this.cancellationService.getOrderCancellationRequest(id);
  }

  /**
   * 獲取團購主待審核的撤銷申請
   */
  @Get('cancellation-requests/pending')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getPendingCancellationRequests(@Request() req: any) {
    return this.cancellationService.getLeaderPendingCancellationRequests(
      req.user.id,
    );
  }

  /**
   * 審核撤銷申請
   */
  @Put('cancellation-requests/:requestId/review')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async reviewCancellationRequest(
    @Param('requestId') requestId: string,
    @Request() req: any,
    @Body()
    data: {
      decision: 'approve' | 'reject';
      reviewNotes?: string;
    },
  ) {
    return this.cancellationService.reviewCancellationRequest(
      requestId,
      req.user.id,
      data.decision,
      data.reviewNotes,
    );
  }

  /**
   * 獲取撤銷申請統計
   */
  @Get('cancellation-requests/stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getCancellationStats(@Request() req: any) {
    return this.cancellationService.getCancellationStats(req.user.id);
  }
}
