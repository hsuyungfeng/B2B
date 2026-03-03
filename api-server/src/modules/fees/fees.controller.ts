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
import { FeesService } from './fees.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities';
import { FeeStatus } from './entities/platform-fee.entity';

@Controller('fees')
export class FeesController {
  constructor(private readonly feesService: FeesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Query('userId') userId?: string,
    @Query('status') status?: FeeStatus,
    @Query('period') period?: string,
  ) {
    const filters: any = {};

    if (userId) {
      filters.userId = userId;
    }
    if (status) {
      filters.status = status;
    }
    if (period) {
      filters.period = period;
    }

    return this.feesService.findAll(filters);
  }

  @Get('my-fees')
  @UseGuards(JwtAuthGuard)
  async getMyFees(@Request() req: any) {
    return this.feesService.findByUser(req.user.id);
  }

  @Get('my-unpaid')
  @UseGuards(JwtAuthGuard)
  async getMyUnpaidFees(@Request() req: any) {
    return this.feesService.getUnpaidFees(req.user.id);
  }

  @Get('my-stats')
  @UseGuards(JwtAuthGuard)
  async getMyStats(@Request() req: any) {
    return this.feesService.getStats(req.user.id);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async getAllStats(@Query('userType') userType?: UserRole) {
    return this.feesService.getAllStats(userType);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.feesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async create(
    @Body()
    data: {
      userId: string;
      userType: UserRole;
      period: string;
      orderTotal: number;
      feeRate: number;
      dueDate?: string;
    },
  ) {
    return this.feesService.create({
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
    });
  }

  @Put(':id/paid')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async markAsPaid(@Param('id') id: string) {
    return this.feesService.markAsPaid(id);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Body() data: { status: FeeStatus },
  ) {
    return this.feesService.updateStatus(id, data.status);
  }
}
