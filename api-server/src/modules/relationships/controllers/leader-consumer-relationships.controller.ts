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
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities';
import { LeaderConsumerRelationshipsService } from '../services/leader-consumer-relationships.service';
import { CreateLeaderConsumerRelationshipDto } from '../dto/create-leader-consumer-relationship.dto';
import { UpdateLeaderConsumerRelationshipDto } from '../dto/update-leader-consumer-relationship.dto';
import { LeaderConsumerFiltersDto } from '../dto/leader-consumer-filters.dto';

@ApiTags('團購主-消費者關係管理')
@Controller('leader-consumer/relationships')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class LeaderConsumerRelationshipsController {
  constructor(
    private readonly relationshipsService: LeaderConsumerRelationshipsService,
  ) {}

  @Post()
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '創建團購主-消費者關係' })
  @ApiResponse({ status: 201, description: '關係創建成功' })
  @ApiResponse({ status: 400, description: '請求參數錯誤' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '用戶不存在' })
  @ApiResponse({ status: 409, description: '關係已存在' })
  async createRelationship(
    @Request() req,
    @Body() createDto: CreateLeaderConsumerRelationshipDto,
  ) {
    const leaderId = req.user.id;

    return this.relationshipsService.createRelationship(
      leaderId,
      createDto.consumerId,
    );
  }

  @Get('my-consumers')
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '獲取我的消費者列表' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'inactive', 'pending'],
  })
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getMyConsumers(
    @Request() req,
    @Query() filters: LeaderConsumerFiltersDto,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const leaderId = req.user.id;

    return this.relationshipsService.getConsumersByLeader(leaderId, filters);
  }

  @Get('my-leaders')
  @Roles(UserRole.CONSUMER)
  @ApiOperation({ summary: '獲取我的團購主列表' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'inactive', 'pending'],
  })
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getMyLeaders(
    @Request() req,
    @Query() filters: LeaderConsumerFiltersDto,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const consumerId = req.user.id;

    return this.relationshipsService.getLeadersByConsumer(consumerId, filters);
  }

  @Get('stats')
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '獲取關係統計數據' })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getRelationshipStats(@Request() req) {
    const leaderId = req.user.id;

    return this.relationshipsService.getRelationshipStats(leaderId);
  }

  @Put(':relationshipId')
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '更新關係狀態' })
  @ApiResponse({ status: 200, description: '更新成功' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '關係不存在' })
  async updateRelationship(
    @Request() req,
    @Param('relationshipId') relationshipId: string,
    @Body() updateDto: UpdateLeaderConsumerRelationshipDto,
  ) {
    const leaderId = req.user.id;

    if (!updateDto.status) {
      throw new BadRequestException('狀態為必填欄位');
    }

    return this.relationshipsService.updateRelationshipStatus(
      relationshipId,
      leaderId,
      updateDto.status,
      updateDto.notes,
    );
  }

  @Delete(':relationshipId')
  @Roles(UserRole.LEADER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '刪除關係' })
  @ApiResponse({ status: 204, description: '刪除成功' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '關係不存在' })
  async deleteRelationship(
    @Request() req,
    @Param('relationshipId') relationshipId: string,
  ) {
    const leaderId = req.user.id;

    await this.relationshipsService.deleteRelationship(
      relationshipId,
      leaderId,
    );
  }

  @Get('check/:consumerId')
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '檢查是否可以建立關係' })
  @ApiResponse({ status: 200, description: '檢查成功' })
  @ApiResponse({ status: 403, description: '超出範圍' })
  async checkRelationship(
    @Request() req,
    @Param('consumerId') consumerId: string,
  ) {
    const leaderId = req.user.id;

    return this.relationshipsService.checkConsumerDistance(
      leaderId,
      consumerId,
    );
  }

  @Get('admin/dashboard')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '管理員儀表板數據' })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getAdminDashboard() {
    return this.relationshipsService.getAdminDashboard();
  }

  @Get('export/csv')
  @Roles(UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '導出關係數據為CSV' })
  @ApiResponse({ status: 200, description: '導出成功' })
  async exportToCsv(@Request() req) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.exportRelationships(userId, userRole);
  }
}
