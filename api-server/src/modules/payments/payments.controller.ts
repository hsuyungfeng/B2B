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
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities';
import { PaymentStatus } from './entities/payment-record.entity';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Query('userId') userId?: string,
    @Query('orderId') orderId?: string,
    @Query('status') status?: PaymentStatus,
  ) {
    const filters: any = {};

    if (userId) {
      filters.userId = userId;
    }
    if (orderId) {
      filters.orderId = orderId;
    }
    if (status) {
      filters.status = status;
    }

    return this.paymentsService.findAll(filters);
  }

  @Get('my-payments')
  @UseGuards(JwtAuthGuard)
  async getMyPayments(@Request() req: any) {
    return this.paymentsService.findByUser(req.user.id);
  }

  @Get('my-stats')
  @UseGuards(JwtAuthGuard)
  async getMyStats(@Request() req: any) {
    return this.paymentsService.getStats(req.user.id);
  }

  @Get('by-order')
  @UseGuards(JwtAuthGuard)
  async getByOrder(
    @Query('orderId') orderId: string,
    @Query('orderType') orderType: string,
  ) {
    return this.paymentsService.findByOrder(orderId, orderType);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async getAllStats() {
    return this.paymentsService.getStats();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Request() req: any,
    @Body()
    data: {
      orderId: string;
      orderType: string;
      amount: number;
      paymentMethod?: string;
    },
  ) {
    return this.paymentsService.create({
      ...data,
      userId: req.user.id,
    });
  }

  @Put(':id/paid')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.LEADER)
  async markAsPaid(
    @Param('id') id: string,
    @Body() data: { transactionId?: string },
  ) {
    return this.paymentsService.markAsPaid(id, data.transactionId);
  }

  @Put(':id/failed')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async markAsFailed(@Param('id') id: string) {
    return this.paymentsService.markAsFailed(id);
  }

  @Put(':id/refund')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async refund(@Param('id') id: string) {
    return this.paymentsService.refund(id);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Body() data: { status: PaymentStatus; transactionId?: string },
  ) {
    return this.paymentsService.updateStatus(
      id,
      data.status,
      data.transactionId,
    );
  }
}
