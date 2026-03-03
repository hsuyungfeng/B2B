import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { BonusService } from './bonus.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities';
import { BonusStatus } from './entities/bonus-log.entity';

@Controller('bonus')
export class BonusController {
  constructor(private readonly bonusService: BonusService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Query('userId') userId?: string,
    @Query('status') status?: BonusStatus,
  ) {
    return this.bonusService.findAll({ userId, status });
  }

  @Get('my-balance')
  @UseGuards(JwtAuthGuard)
  async getMyBalance(@Request() req: any) {
    return this.bonusService.getBalance(req.user.id);
  }

  @Get('my-stats')
  @UseGuards(JwtAuthGuard)
  async getMyStats(@Request() req: any) {
    return this.bonusService.getStats(req.user.id);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async getAllStats(@Query('userType') userType?: UserRole) {
    return this.bonusService.getAllStats(userType);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.bonusService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async create(
    @Body()
    data: {
      userId: string;
      userType: UserRole;
      amount: number;
      orderId?: string;
      reason?: string;
    },
  ) {
    return this.bonusService.create(data);
  }
}
