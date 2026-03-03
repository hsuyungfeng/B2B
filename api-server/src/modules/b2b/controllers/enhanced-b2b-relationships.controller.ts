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
import { EnhancedB2bRelationshipsService } from '../relationships/enhanced-b2b-relationships.service';
import { CreateRelationshipRequestDto } from '../dto/create-relationship-request.dto';
import { ApproveRejectRequestDto } from '../dto/approve-reject-request.dto';
import { UpdateRelationshipDto } from '../dto/update-relationship.dto';
import { RelationshipFiltersDto } from '../dto/relationship-filters.dto';

@ApiTags('供應商-團購主關係管理')
@Controller('b2b/relationships')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class EnhancedB2bRelationshipsController {
  constructor(
    private readonly relationshipsService: EnhancedB2bRelationshipsService,
  ) {}

  @Post('requests')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '創建關係申請' })
  @ApiResponse({ status: 201, description: '申請創建成功' })
  @ApiResponse({ status: 400, description: '請求參數錯誤' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '用戶不存在' })
  @ApiResponse({ status: 409, description: '關係已存在' })
  async createRelationshipRequest(
    @Request() req,
    @Body() createDto: CreateRelationshipRequestDto,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.requestRelationship(
      createDto.supplierId,
      createDto.leaderId,
      userRole,
      createDto.message,
    );
  }

  @Get('requests')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取關係申請列表' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
  })
  @ApiQuery({
    name: 'requesterRole',
    required: false,
    enum: ['supplier', 'leader'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getRelationshipRequests(
    @Request() req,
    @Query('status') status?: string,
    @Query('requesterRole') requesterRole?: 'supplier' | 'leader',
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    // 簡化版本，只獲取待處理申請
    return this.relationshipsService.getPendingRequests(userId, userRole);
  }

  @Put('requests/:requestId/approve')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '批准關係申請' })
  @ApiResponse({ status: 200, description: '批准成功' })
  @ApiResponse({ status: 403, description: '沒有審核權限' })
  @ApiResponse({ status: 404, description: '申請不存在' })
  async approveRelationshipRequest(
    @Request() req,
    @Param('requestId') requestId: string,
    @Body() approveDto: ApproveRejectRequestDto,
  ) {
    const userId = req.user.id;

    return this.relationshipsService.approveRelationshipRequest(
      requestId,
      userId,
      approveDto.notes,
    );
  }

  @Put('requests/:requestId/reject')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '拒絕關係申請' })
  @ApiResponse({ status: 200, description: '拒絕成功' })
  @ApiResponse({ status: 403, description: '沒有審核權限' })
  @ApiResponse({ status: 404, description: '申請不存在' })
  async rejectRelationshipRequest(
    @Request() req,
    @Param('requestId') requestId: string,
    @Body() rejectDto: ApproveRejectRequestDto,
  ) {
    const userId = req.user.id;

    return this.relationshipsService.rejectRelationshipRequest(
      requestId,
      userId,
      rejectDto.reason,
    );
  }

  @Get('nearby-leaders')
  @Roles(UserRole.SUPPLIER)
  @ApiOperation({ summary: '獲取附近的團購主' })
  @ApiQuery({
    name: 'maxDistance',
    required: false,
    type: Number,
    description: '最大距離（公里）',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: '名稱篩選',
  })
  @ApiQuery({
    name: 'ratingMin',
    required: false,
    type: Number,
    description: '最低評分',
  })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getNearbyLeaders(
    @Request() req,
    @Query() filters: RelationshipFiltersDto,
  ) {
    const supplierId = req.user.id;

    return this.relationshipsService.searchLeaders(supplierId, filters);
  }

  @Get('nearby-suppliers')
  @Roles(UserRole.LEADER)
  @ApiOperation({ summary: '獲取附近的供應商' })
  @ApiQuery({
    name: 'maxDistance',
    required: false,
    type: Number,
    description: '最大距離（公里）',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: '名稱篩選',
  })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getNearbySuppliers(
    @Request() req,
    @Query('withinDistance') withinDistance?: number,
    @Query('searchTerm') searchTerm?: string,
  ) {
    const leaderId = req.user.id;

    return this.relationshipsService.getNearbySuppliers(leaderId, {
      withinDistance,
      searchTerm,
    });
  }

  @Get('my-relationships')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '獲取我的關係列表' })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'inactive'] })
  @ApiQuery({
    name: 'statusDetail',
    required: false,
    enum: ['pending', 'approved', 'rejected', 'suspended', 'terminated'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getMyRelationships(
    @Request() req,
    @Query('status') status?: string,
    @Query('statusDetail') statusDetail?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.getMyRelationships(userId, userRole, {
      status: status as any,
      statusDetail: statusDetail as any,
      page: Number(page),
      limit: Number(limit),
    });
  }

  @Get('stats')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '獲取關係統計數據' })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getRelationshipStats(@Request() req) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.getRelationshipStats(userId, userRole);
  }

  @Put('relationships/:relationshipId/suspend')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '暫停關係' })
  @ApiResponse({ status: 200, description: '暫停成功' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '關係不存在' })
  async suspendRelationship(
    @Request() req,
    @Param('relationshipId') relationshipId: string,
    @Body('reason') reason?: string,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.suspendRelationship(
      relationshipId,
      userId,
      userRole,
      reason,
    );
  }

  @Put('relationships/:relationshipId/terminate')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '終止關係' })
  @ApiResponse({ status: 200, description: '終止成功' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '關係不存在' })
  async terminateRelationship(
    @Request() req,
    @Param('relationshipId') relationshipId: string,
    @Body('reason') reason?: string,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.terminateRelationship(
      relationshipId,
      userId,
      userRole,
      reason,
    );
  }

  @Put('relationships/:relationshipId/reactivate')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER)
  @ApiOperation({ summary: '重新激活關係' })
  @ApiResponse({ status: 200, description: '激活成功' })
  @ApiResponse({ status: 403, description: '沒有權限' })
  @ApiResponse({ status: 404, description: '關係不存在' })
  async reactivateRelationship(
    @Request() req,
    @Param('relationshipId') relationshipId: string,
    @Body('notes') notes?: string,
  ) {
    const userId = req.user.id;
    const userRole = req.user.role;

    return this.relationshipsService.createReactivationRequest(
      relationshipId,
      userId,
      userRole,
      notes,
    );
  }

  @Get('admin/dashboard')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '管理員儀表板數據' })
  @ApiResponse({ status: 200, description: '獲取成功' })
  async getAdminDashboard() {
    return this.relationshipsService.getAdminDashboard();
  }

  @Get('check-distance/:supplierId/:leaderId')
  @Roles(UserRole.SUPPLIER, UserRole.LEADER, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: '檢查地理距離' })
  @ApiResponse({ status: 200, description: '檢查成功' })
  @ApiResponse({ status: 404, description: '用戶不存在' })
  async checkDistance(
    @Param('supplierId') supplierId: string,
    @Param('leaderId') leaderId: string,
  ) {
    return this.relationshipsService.checkDistance(supplierId, leaderId);
  }
}
