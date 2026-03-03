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
import { PickupPointsService } from './pickup-points.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';

@Controller('b2c/pickup-points')
export class PickupPointsController {
  constructor(private readonly pickupPointsService: PickupPointsService) {}

  @Get()
  async findAll(@Query('leaderId') leaderId?: string) {
    return this.pickupPointsService.findAll(leaderId);
  }

  @Get('nearby')
  async findNearby(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
    @Query('radius') radius?: string,
  ) {
    return this.pickupPointsService.findNearby(
      parseFloat(latitude),
      parseFloat(longitude),
      radius ? parseFloat(radius) : 5,
    );
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getMyPickupPoints(@Request() req: any) {
    return this.pickupPointsService.findByLeader(req.user.id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.pickupPointsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async create(@Request() req: any, @Body() data: any) {
    return this.pickupPointsService.create(req.user.id, data);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async update(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: any,
  ) {
    return this.pickupPointsService.update(id, req.user.id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.LEADER)
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.pickupPointsService.delete(id, req.user.id);
  }
}
