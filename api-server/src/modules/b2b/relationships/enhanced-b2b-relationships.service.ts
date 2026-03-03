import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  B2bRelationship,
  RelationshipStatus,
  RelationshipDetailStatus,
} from '../entities/b2b-relationship.entity';
import {
  B2bRelationshipRequest,
  RelationshipRequestStatus,
} from '../entities/b2b-relationship-request.entity';
import { DistanceCalculationService } from '../../shared/services/distance-calculation.service';
import { ApprovalRulesEngine } from '../../shared/services/approval-rules-engine.service';
import { User, UserRole } from '../../users/entities';

export interface RelationshipStats {
  totalRelationships: number;
  activeRelationships: number;
  pendingRequests: number;
  averageDistance: number;
  topSuppliers: Array<{ supplierId: string; count: number }>;
  topLeaders: Array<{ leaderId: string; count: number }>;
}

export interface RelationshipRequestWithDistance {
  request: B2bRelationshipRequest;
  distanceKm: number;
  withinLimit: boolean;
}

@Injectable()
export class EnhancedB2bRelationshipsService {
  private readonly logger = new Logger(EnhancedB2bRelationshipsService.name);

  constructor(
    @InjectRepository(B2bRelationship)
    private relationshipsRepository: Repository<B2bRelationship>,
    @InjectRepository(B2bRelationshipRequest)
    private relationshipRequestRepository: Repository<B2bRelationshipRequest>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private distanceCalculationService: DistanceCalculationService,
    private approvalRulesEngine: ApprovalRulesEngine,
  ) {}

  /**
   * 申請建立關係
   */
  async requestRelationship(
    supplierId: string,
    leaderId: string,
    requesterRole: UserRole.SUPPLIER | UserRole.LEADER,
    message?: string,
  ): Promise<B2bRelationshipRequest> {
    try {
      // 檢查用戶是否存在
      const [supplier, leader] = await Promise.all([
        this.userRepository.findOne({
          where: { id: supplierId, role: UserRole.SUPPLIER },
        }),
        this.userRepository.findOne({
          where: { id: leaderId, role: UserRole.LEADER },
        }),
      ]);

      if (!supplier) {
        throw new NotFoundException('供應商不存在');
      }
      if (!leader) {
        throw new NotFoundException('團購主不存在');
      }

      // 檢查是否已有關係
      const existingRelationship = await this.relationshipsRepository.findOne({
        where: { supplierId, leaderId },
      });

      if (existingRelationship) {
        if (existingRelationship.status === RelationshipStatus.ACTIVE) {
          throw new ConflictException('關係已存在');
        }
        // 如果關係存在但非活躍，可以重新激活
        return this.reactivateRelationship(
          existingRelationship.id,
          requesterRole,
        );
      }

      // 檢查是否已有待處理的申請
      const existingRequest = await this.relationshipRequestRepository.findOne({
        where: {
          supplierId,
          leaderId,
          status: RelationshipRequestStatus.PENDING,
        },
      });

      if (existingRequest) {
        throw new ConflictException('已有待處理的申請');
      }

      // 計算距離
      const distanceCheck =
        await this.distanceCalculationService.checkUsersDistance(
          supplierId,
          leaderId,
        );

      // 創建申請
      const request = this.relationshipRequestRepository.create({
        supplierId,
        leaderId,
        requesterRole,
        message,
        distanceKm: distanceCheck.distanceKm,
        status: RelationshipRequestStatus.PENDING,
      });

      const savedRequest =
        await this.relationshipRequestRepository.save(request);

      // 檢查是否需要自動審核
      const autoApproval =
        await this.approvalRulesEngine.checkAutoApproval(savedRequest);

      if (autoApproval.autoApprove) {
        await this.approveRelationshipRequest(
          savedRequest.id,
          requesterRole,
          '系統自動批准',
        );
        return savedRequest;
      } else if (autoApproval.autoReject) {
        await this.rejectRelationshipRequest(
          savedRequest.id,
          requesterRole,
          autoApproval.reason || '系統自動拒絕',
        );
        return savedRequest;
      }

      return savedRequest;
    } catch (error) {
      this.logger.error(`申請建立關係失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 審核關係申請
   */
  async approveRelationshipRequest(
    requestId: string,
    approverId: string,
    notes?: string,
  ): Promise<B2bRelationship> {
    try {
      const request = await this.relationshipRequestRepository.findOne({
        where: { id: requestId },
        relations: ['supplier', 'leader'],
      });

      if (!request) {
        throw new NotFoundException('申請不存在');
      }

      // 檢查審核權限
      const canApprove = await this.checkApprovalPermission(
        request.supplierId,
        request.leaderId,
        approverId,
      );

      if (!canApprove) {
        throw new ForbiddenException('沒有審核權限');
      }

      // 更新申請狀態
      request.status = RelationshipRequestStatus.APPROVED;
      request.respondedAt = new Date();
      await this.relationshipRequestRepository.save(request);

      // 創建或更新關係
      let relationship = await this.relationshipsRepository.findOne({
        where: { supplierId: request.supplierId, leaderId: request.leaderId },
      });

      if (relationship) {
        // 更新現有關係
        relationship.status = RelationshipStatus.ACTIVE;
        relationship.statusDetail = RelationshipDetailStatus.APPROVED;
        relationship.distanceKm = request.distanceKm;
        relationship.approvedAt = new Date();
        relationship.notes = notes || null;
      } else {
        // 創建新關係
        relationship = this.relationshipsRepository.create({
          supplierId: request.supplierId,
          leaderId: request.leaderId,
          status: RelationshipStatus.ACTIVE,
          statusDetail: RelationshipDetailStatus.APPROVED,
          distanceKm: request.distanceKm,
          approvedAt: new Date(),
          notes,
          requiresApproval: true, // 預設需要審核
        });
      }

      return this.relationshipsRepository.save(relationship);
    } catch (error) {
      this.logger.error(`審核關係申請失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 拒絕關係申請
   */
  async rejectRelationshipRequest(
    requestId: string,
    approverId: string,
    reason?: string,
  ): Promise<B2bRelationshipRequest> {
    try {
      const request = await this.relationshipRequestRepository.findOne({
        where: { id: requestId },
      });

      if (!request) {
        throw new NotFoundException('申請不存在');
      }

      // 檢查審核權限
      const canReject = await this.checkApprovalPermission(
        request.supplierId,
        request.leaderId,
        approverId,
      );

      if (!canReject) {
        throw new ForbiddenException('沒有審核權限');
      }

      // 更新申請狀態
      request.status = RelationshipRequestStatus.REJECTED;
      request.rejectionReason = reason || null;
      request.respondedAt = new Date();

      return this.relationshipRequestRepository.save(request);
    } catch (error) {
      this.logger.error(`拒絕關係申請失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 檢查地理距離
   */
  async checkDistance(
    supplierId: string,
    leaderId: string,
  ): Promise<{ distanceKm: number; withinLimit: boolean }> {
    try {
      return await this.distanceCalculationService.checkUsersDistance(
        supplierId,
        leaderId,
      );
    } catch (error) {
      this.logger.error(`檢查地理距離失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取關係統計
   */
  async getRelationshipStats(
    userId: string,
    userRole: string,
  ): Promise<RelationshipStats> {
    try {
      let relationships: B2bRelationship[] = [];
      let pendingRequests: B2bRelationshipRequest[] = [];

      if (userRole === 'supplier') {
        relationships = await this.relationshipsRepository.find({
          where: { supplierId: userId },
        });
        pendingRequests = await this.relationshipRequestRepository.find({
          where: {
            supplierId: userId,
            status: RelationshipRequestStatus.PENDING,
          },
        });
      } else if (userRole === 'leader') {
        relationships = await this.relationshipsRepository.find({
          where: { leaderId: userId },
        });
        pendingRequests = await this.relationshipRequestRepository.find({
          where: {
            leaderId: userId,
            status: RelationshipRequestStatus.PENDING,
          },
        });
      } else {
        // 管理員查看所有
        relationships = await this.relationshipsRepository.find();
        pendingRequests = await this.relationshipRequestRepository.find({
          where: { status: RelationshipRequestStatus.PENDING },
        });
      }

      // 計算平均距離
      const distances = relationships
        .filter((r) => r.distanceKm !== null)
        .map((r) => r.distanceKm);
      const averageDistance =
        distances.length > 0
          ? distances.reduce((sum, dist) => sum + dist, 0) / distances.length
          : 0;

      // 統計頂級供應商和團購主
      const supplierCounts = this.countBySupplier(relationships);
      const leaderCounts = this.countByLeader(relationships);

      return {
        totalRelationships: relationships.length,
        activeRelationships: relationships.filter(
          (r) => r.status === RelationshipStatus.ACTIVE,
        ).length,
        pendingRequests: pendingRequests.length,
        averageDistance: parseFloat(averageDistance.toFixed(2)),
        topSuppliers: supplierCounts.slice(0, 5),
        topLeaders: leaderCounts.slice(0, 5),
      };
    } catch (error) {
      this.logger.error(`獲取關係統計失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 搜尋團購主
   */
  async searchLeaders(
    supplierId: string,
    filters?: {
      name?: string;
      area?: string;
      maxDistance?: number;
      minRating?: number;
    },
  ): Promise<
    Array<{
      leader: User;
      distanceKm: number;
      existingRelationship?: B2bRelationship;
    }>
  > {
    try {
      // 獲取供應商位置
      const supplier = await this.userRepository.findOne({
        where: { id: supplierId },
        relations: ['supplierProfile'],
      });

      if (!supplier || !supplier.supplierProfile) {
        throw new NotFoundException('供應商位置資訊不完整');
      }

      const supplierLocation = {
        latitude: supplier.supplierProfile.latitude,
        longitude: supplier.supplierProfile.longitude,
      };

      // 獲取範圍內的團購主
      const maxDistance = filters?.maxDistance || 50; // 預設50公里
      const leadersWithDistance =
        await this.distanceCalculationService.getUsersWithinRadius(
          supplierLocation,
          maxDistance,
          UserRole.LEADER,
        );

      // 應用其他篩選條件
      let filteredLeaders = leadersWithDistance;

      if (filters?.name) {
        filteredLeaders = filteredLeaders.filter((item) => {
          const leaderName = item.user.leaderProfile?.name || '';
          const email = item.user.email || '';
          return (
            leaderName.toLowerCase().includes(filters.name!.toLowerCase()) ||
            email.toLowerCase().includes(filters.name!.toLowerCase())
          );
        });
      }

      if (filters?.area) {
        filteredLeaders = filteredLeaders.filter((item) =>
          item.user.leaderProfile?.area
            ?.toLowerCase()
            .includes(filters.area!.toLowerCase()),
        );
      }

      if (filters?.minRating) {
        filteredLeaders = filteredLeaders.filter(
          (item) =>
            (item.user.leaderProfile?.rating || 0) >= filters.minRating!,
        );
      }

      // 獲取現有關系列表
      const existingRelationships = await this.relationshipsRepository.find({
        where: { supplierId },
      });

      const relationshipMap = new Map(
        existingRelationships.map((rel) => [rel.leaderId, rel]),
      );

      // 返回結果
      return filteredLeaders.map((item) => ({
        leader: item.user,
        distanceKm: item.distanceKm,
        existingRelationship: relationshipMap.get(item.user.id),
      }));
    } catch (error) {
      this.logger.error(`搜尋團購主失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 暫停關係
   */
  async suspendRelationship(
    relationshipId: string,
    userId: string,
    userRole: string,
    reason?: string,
  ): Promise<B2bRelationship> {
    try {
      const relationship = await this.relationshipsRepository.findOne({
        where: { id: relationshipId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在');
      }

      // 檢查權限
      if (userRole === 'supplier' && relationship.supplierId !== userId) {
        throw new ForbiddenException('只能暫停自己的關係');
      }

      if (userRole === 'leader' && relationship.leaderId !== userId) {
        throw new ForbiddenException('只能暫停自己的關係');
      }

      relationship.status = RelationshipStatus.INACTIVE;
      relationship.statusDetail = RelationshipDetailStatus.SUSPENDED;
      relationship.notes = reason || null;

      return this.relationshipsRepository.save(relationship);
    } catch (error) {
      this.logger.error(`暫停關係失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 終止關係
   */
  async terminateRelationship(
    relationshipId: string,
    userId: string,
    userRole: string,
    reason?: string,
  ): Promise<B2bRelationship> {
    try {
      const relationship = await this.relationshipsRepository.findOne({
        where: { id: relationshipId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在');
      }

      // 檢查權限
      if (userRole === 'supplier' && relationship.supplierId !== userId) {
        throw new ForbiddenException('只能終止自己的關係');
      }

      if (userRole === 'leader' && relationship.leaderId !== userId) {
        throw new ForbiddenException('只能終止自己的關係');
      }

      relationship.status = RelationshipStatus.INACTIVE;
      relationship.statusDetail = RelationshipDetailStatus.TERMINATED;
      relationship.notes = reason || null;

      return this.relationshipsRepository.save(relationship);
    } catch (error) {
      this.logger.error(`終止關係失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 重新激活關係
   */
  private async reactivateRelationship(
    relationshipId: string,
    requesterRole: string,
  ): Promise<B2bRelationshipRequest> {
    const relationship = await this.relationshipsRepository.findOne({
      where: { id: relationshipId },
    });

    if (!relationship) {
      throw new NotFoundException('關係不存在');
    }

    // 創建重新激活申請
    const request = this.relationshipRequestRepository.create({
      supplierId: relationship.supplierId,
      leaderId: relationship.leaderId,
      requesterRole: requesterRole as 'supplier' | 'leader',
      message: '重新激活關係申請',
      distanceKm: relationship.distanceKm,
      status: RelationshipRequestStatus.PENDING,
    });

    return this.relationshipRequestRepository.save(request);
  }

  /**
   * 檢查審核權限
   */
  private async checkApprovalPermission(
    supplierId: string,
    leaderId: string,
    approverId: string,
  ): Promise<boolean> {
    // 獲取審核者資訊
    const approver = await this.userRepository.findOne({
      where: { id: approverId },
    });

    if (!approver) {
      return false;
    }

    // 系統管理員可以審核所有
    if (approver.role === 'super_admin') {
      return true;
    }

    // 供應商只能審核自己的申請
    if (approver.role === 'supplier' && approver.id === supplierId) {
      return true;
    }

    // 團購主只能審核自己的申請
    if (approver.role === 'leader' && approver.id === leaderId) {
      return true;
    }

    return false;
  }

  /**
   * 按供應商統計
   */
  private countBySupplier(
    relationships: B2bRelationship[],
  ): Array<{ supplierId: string; count: number }> {
    const counts = new Map<string, number>();

    for (const rel of relationships) {
      if (rel.status === RelationshipStatus.ACTIVE) {
        counts.set(rel.supplierId, (counts.get(rel.supplierId) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .map(([supplierId, count]) => ({ supplierId, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * 按團購主統計
   */
  private countByLeader(
    relationships: B2bRelationship[],
  ): Array<{ leaderId: string; count: number }> {
    const counts = new Map<string, number>();

    for (const rel of relationships) {
      if (rel.status === RelationshipStatus.ACTIVE) {
        counts.set(rel.leaderId, (counts.get(rel.leaderId) || 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .map(([leaderId, count]) => ({ leaderId, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * 獲取待處理申請列表
   */
  async getPendingRequests(
    userId: string,
    userRole: string,
  ): Promise<B2bRelationshipRequest[]> {
    try {
      const whereCondition: any = { status: RelationshipRequestStatus.PENDING };

      if (userRole === 'supplier') {
        whereCondition.supplierId = userId;
      } else if (userRole === 'leader') {
        whereCondition.leaderId = userId;
      }
      // 管理員不添加條件，查看所有

      return this.relationshipRequestRepository.find({
        where: whereCondition,
        relations: ['supplier', 'leader'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(`獲取待處理申請失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取申請詳情
   */
  async getRequestDetails(requestId: string): Promise<B2bRelationshipRequest> {
    try {
      const request = await this.relationshipRequestRepository.findOne({
        where: { id: requestId },
        relations: ['supplier', 'leader'],
      });

      if (!request) {
        throw new NotFoundException('申請不存在');
      }

      return request;
    } catch (error) {
      this.logger.error(`獲取申請詳情失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 取消申請
   */
  async cancelRequest(
    requestId: string,
    userId: string,
    userRole: string,
  ): Promise<B2bRelationshipRequest> {
    try {
      const request = await this.relationshipRequestRepository.findOne({
        where: { id: requestId },
      });

      if (!request) {
        throw new NotFoundException('申請不存在');
      }

      // 檢查權限
      if (userRole === 'supplier' && request.supplierId !== userId) {
        throw new ForbiddenException('只能取消自己的申請');
      }

      if (userRole === 'leader' && request.leaderId !== userId) {
        throw new ForbiddenException('只能取消自己的申請');
      }

      if (request.status !== RelationshipRequestStatus.PENDING) {
        throw new BadRequestException('只能取消待處理的申請');
      }

      request.status = RelationshipRequestStatus.CANCELLED;
      request.respondedAt = new Date();

      return this.relationshipRequestRepository.save(request);
    } catch (error) {
      this.logger.error(`取消申請失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取附近的供應商
   */
  async getNearbySuppliers(
    leaderId: string,
    filters?: {
      withinDistance?: number;
      searchTerm?: string;
    },
  ): Promise<Array<{
    supplier: User;
    distanceKm: number;
    withinLimit: boolean;
    relationshipStatus?: RelationshipStatus;
  }>> {
    try {
      const leader = await this.userRepository.findOne({
        where: { id: leaderId, role: UserRole.LEADER },
      });

      if (!leader) {
        throw new NotFoundException('團購主不存在');
      }

      // 獲取所有供應商
      const query = this.userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.supplierProfile', 'supplierProfile')
        .where('user.role = :role', { role: UserRole.SUPPLIER })
        .andWhere('user.status = :status', { status: 'active' });

      if (filters?.searchTerm) {
        query.andWhere(
          '(user.email LIKE :search OR supplierProfile.companyName LIKE :search)',
          { search: `%${filters.searchTerm}%` },
        );
      }

      const suppliers = await query.getMany();

      // 計算每個供應商的距離和關係狀態
      const results = await Promise.all(
        suppliers.map(async (supplier) => {
          let distanceKm = 0;
          let withinLimit = true;

          if (supplier.supplierProfile?.latitude && supplier.supplierProfile?.longitude) {
            const leaderProfile = leader.leaderProfile;
            if (leaderProfile?.latitude && leaderProfile?.longitude) {
              distanceKm = await this.distanceCalculationService.calculateDistance(
                leaderProfile.latitude,
                leaderProfile.longitude,
                supplier.supplierProfile.latitude,
                supplier.supplierProfile.longitude,
              );
              withinLimit = distanceKm <= (filters?.withinDistance || 5);
            }
          }

          // 獲取關係狀態
          const relationship = await this.relationshipsRepository.findOne({
            where: {
              supplierId: supplier.id,
              leaderId,
            },
          });

          return {
            supplier,
            distanceKm,
            withinLimit,
            relationshipStatus: relationship?.status,
          };
        }),
      );

      return results;
    } catch (error) {
      this.logger.error(`獲取附近供應商失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取我的關係列表
   */
  async getMyRelationships(
    userId: string,
    userRole: UserRole,
    options?: {
      status?: RelationshipStatus;
      statusDetail?: RelationshipDetailStatus;
      page?: number;
      limit?: number;
    },
  ): Promise<{
    data: Array<{
      id: string;
      supplierId?: string;
      leaderId?: string;
      status: RelationshipStatus;
      statusDetail: RelationshipDetailStatus;
      distanceKm: number;
      createdAt: Date;
      updatedAt: Date;
      partner?: {
        id: string;
        email: string;
        companyName?: string;
        name?: string;
      };
    }>;
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const page = options?.page || 1;
      const limit = options?.limit || 20;
      const skip = (page - 1) * limit;

      const query = this.relationshipsRepository.createQueryBuilder('rel');

      if (userRole === UserRole.SUPPLIER) {
        query.where('rel.supplierId = :userId', { userId });
      } else if (userRole === UserRole.LEADER) {
        query.where('rel.leaderId = :userId', { userId });
      }

      if (options?.status) {
        query.andWhere('rel.status = :status', { status: options.status });
      }

      if (options?.statusDetail) {
        query.andWhere('rel.statusDetail = :statusDetail', {
          statusDetail: options.statusDetail,
        });
      }

      const [relationships, total] = await query
        .leftJoinAndSelect('rel.supplier', 'supplier')
        .leftJoinAndSelect('rel.leader', 'leader')
        .leftJoinAndSelect('supplier.supplierProfile', 'supplierProfile')
        .leftJoinAndSelect('leader.leaderProfile', 'leaderProfile')
        .orderBy('rel.createdAt', 'DESC')
        .skip(skip)
        .take(limit)
        .getManyAndCount();

      const data = relationships.map((rel) => ({
        id: rel.id,
        supplierId: rel.supplierId,
        leaderId: rel.leaderId,
        status: rel.status,
        statusDetail: rel.statusDetail,
        distanceKm: rel.distanceKm,
        createdAt: rel.createdAt,
        updatedAt: rel.updatedAt,
        partner:
          userRole === UserRole.SUPPLIER
            ? {
                id: rel.leader?.id,
                email: rel.leader?.email,
                name: rel.leader?.leaderProfile?.name,
              }
            : {
                id: rel.supplier?.id,
                email: rel.supplier?.email,
                companyName: rel.supplier?.supplierProfile?.companyName,
              },
      }));

      return { data, total, page, limit };
    } catch (error) {
      this.logger.error(`獲取我的關係列表失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 創建重新激活關係申請
   */
  async createReactivationRequest(
    relationshipId: string,
    userId: string,
    userRole: UserRole,
    notes?: string,
  ): Promise<B2bRelationshipRequest> {
    try {
      const relationship = await this.relationshipsRepository.findOne({
        where: { id: relationshipId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在');
      }

      // 創建重新激活申請
      const request = this.relationshipRequestRepository.create({
        supplierId: relationship.supplierId,
        leaderId: relationship.leaderId,
        requesterRole: userRole === UserRole.SUPPLIER ? 'supplier' : 'leader',
        message: notes || '重新激活關係申請',
        distanceKm: relationship.distanceKm,
        status: RelationshipRequestStatus.PENDING,
      });

      return this.relationshipRequestRepository.save(request);
    } catch (error) {
      this.logger.error(`創建重新激活申請失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取管理員儀表板數據
   */
  async getAdminDashboard(): Promise<{
    totalRelationships: number;
    activeRelationships: number;
    pendingRelationships: number;
    totalSuppliers: number;
    totalLeaders: number;
    averageDistance: number;
    topSuppliers: Array<{
      supplierId: string;
      companyName: string;
      leaderCount: number;
    }>;
    topLeaders: Array<{
      leaderId: string;
      name: string;
      supplierCount: number;
    }>;
    recentRelationships: Array<{
      id: string;
      supplierId: string;
      leaderId: string;
      status: RelationshipStatus;
      createdAt: Date;
    }>;
  }> {
    try {
      const totalRelationships = await this.relationshipsRepository.count();

      const activeRelationships = await this.relationshipsRepository.count({
        where: { status: RelationshipStatus.ACTIVE },
      });

      const pendingRelationships = await this.relationshipsRepository.count({
        where: { statusDetail: RelationshipDetailStatus.PENDING },
      });

      const totalSuppliers = await this.userRepository.count({
        where: { role: UserRole.SUPPLIER, status: 'active' as any },
      });

      const totalLeaders = await this.userRepository.count({
        where: { role: UserRole.LEADER, status: 'active' as any },
      });

      const statsQuery = await this.relationshipsRepository
        .createQueryBuilder('rel')
        .select('AVG(rel.distanceKm)', 'averageDistance')
        .getRawOne();

      const topSuppliers = await this.relationshipsRepository
        .createQueryBuilder('rel')
        .select('rel.supplierId', 'supplierId')
        .addSelect('COUNT(rel.id)', 'leaderCount')
        .leftJoinAndSelect('rel.supplier', 'supplier')
        .leftJoinAndSelect('supplier.supplierProfile', 'supplierProfile')
        .groupBy('rel.supplierId')
        .orderBy('leaderCount', 'DESC')
        .limit(10)
        .getRawMany();

      const topLeaders = await this.relationshipsRepository
        .createQueryBuilder('rel')
        .select('rel.leaderId', 'leaderId')
        .addSelect('COUNT(rel.id)', 'supplierCount')
        .leftJoinAndSelect('rel.leader', 'leader')
        .leftJoinAndSelect('leader.leaderProfile', 'leaderProfile')
        .groupBy('rel.leaderId')
        .orderBy('supplierCount', 'DESC')
        .limit(10)
        .getRawMany();

      const recentRelationships = await this.relationshipsRepository.find({
        order: { createdAt: 'DESC' },
        take: 20,
        select: ['id', 'supplierId', 'leaderId', 'status', 'createdAt'],
      });

      return {
        totalRelationships,
        activeRelationships,
        pendingRelationships,
        totalSuppliers,
        totalLeaders,
        averageDistance: parseFloat(statsQuery?.averageDistance) || 0,
        topSuppliers: topSuppliers.map((s) => ({
          supplierId: s.supplierId,
          companyName: s.supplierProfile?.companyName || '未知',
          leaderCount: parseInt(s.leaderCount),
        })),
        topLeaders: topLeaders.map((l) => ({
          leaderId: l.leaderId,
          name: l.leaderProfile?.name || '未知',
          supplierCount: parseInt(l.supplierCount),
        })),
        recentRelationships,
      };
    } catch (error) {
      this.logger.error(`獲取管理員儀表板數據失敗: ${error.message}`, error.stack);
      throw error;
    }
  }
}
