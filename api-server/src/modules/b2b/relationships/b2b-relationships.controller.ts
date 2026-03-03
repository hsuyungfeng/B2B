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
import { B2bRelationshipsService } from './b2b-relationships.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { RelationshipStatus } from '../entities/b2b-relationship.entity';

@Controller('b2b/relationships')
export class B2bRelationshipsController {
  constructor(private readonly relationshipsService: B2bRelationshipsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Request() req: any,
    @Query('status') status?: RelationshipStatus,
  ) {
    const filters: any = {};

    if (req.user.role === UserRole.SUPPLIER) {
      filters.supplierId = req.user.id;
    } else if (req.user.role === UserRole.LEADER) {
      filters.leaderId = req.user.id;
    }

    if (status) {
      filters.status = status;
    }

    return this.relationshipsService.findAll(filters);
  }

  @Get('my-suppliers')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getMySuppliers(@Request() req: any) {
    return this.relationshipsService.findByLeader(req.user.id);
  }

  @Get('my-leaders')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPPLIER)
  async getMyLeaders(@Request() req: any) {
    return this.relationshipsService.findBySupplier(req.user.id);
  }

  @Get('supplier-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.SUPPLIER)
  async getSupplierStats(@Request() req: any) {
    return this.relationshipsService.getSupplierStats(req.user.id);
  }

  @Get('leader-stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.LEADER)
  async getLeaderStats(@Request() req: any) {
    return this.relationshipsService.getLeaderStats(req.user.id);
  }

  @Get('check')
  @UseGuards(JwtAuthGuard)
  async check(
    @Request() req: any,
    @Query('supplierId') supplierId: string,
    @Query('leaderId') leaderId: string,
  ) {
    const targetSupplierId =
      req.user.role === UserRole.SUPPLIER ? req.user.id : supplierId;
    const targetLeaderId =
      req.user.role === UserRole.LEADER ? req.user.id : leaderId;

    return this.relationshipsService.checkRelationship(
      targetSupplierId,
      targetLeaderId,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    return this.relationshipsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Request() req: any,
    @Body() data: { supplierId: string; leaderId: string },
  ) {
    let supplierId: string;
    let leaderId: string;

    if (req.user.role === UserRole.SUPPLIER) {
      supplierId = req.user.id;
      leaderId = data.leaderId;
    } else if (req.user.role === UserRole.LEADER) {
      leaderId = req.user.id;
      supplierId = data.supplierId;
    } else {
      throw new ForbiddenException('Invalid role for this action');
    }

    if (!supplierId || !leaderId) {
      throw new ForbiddenException('Missing required parameters');
    }

    return this.relationshipsService.create(supplierId, leaderId);
  }

  @Put(':id/deactivate')
  @UseGuards(JwtAuthGuard)
  async deactivate(@Param('id') id: string, @Request() req: any) {
    return this.relationshipsService.deactivate(id, req.user.id, req.user.role);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Request() req: any,
    @Body() data: { status: RelationshipStatus },
  ) {
    return this.relationshipsService.updateStatus(
      id,
      req.user.id,
      req.user.role,
      data.status,
    );
  }
}
