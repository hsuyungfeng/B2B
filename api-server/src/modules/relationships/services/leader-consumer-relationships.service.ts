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
import { User } from '../../users/entities';
import { UserRole } from '../../users/entities/user-role.enum';
import {
  Invitation,
  InvitationStatus,
} from '../../invitations/entities/invitation.entity';
import {
  LeaderConsumerRelationship,
  LeaderConsumerRelationshipStatus,
} from '../entities/leader-consumer-relationship.entity';
import { DistanceCalculationService } from '../../shared/services/distance-calculation.service';

export interface ConsumerWithStats {
  consumer: User;
  relationship: LeaderConsumerRelationship;
  totalOrders: number;
  totalAmount: number;
  lastOrderAt?: Date;
  distanceKm: number;
}

export interface LeaderWithStats {
  leader: User;
  relationship: LeaderConsumerRelationship;
  totalOrders: number;
  totalAmount: number;
  lastOrderAt?: Date;
  distanceKm: number;
}

export interface ConsumerFilters {
  status?: LeaderConsumerRelationshipStatus;
  minOrders?: number;
  minAmount?: number;
  withinDistance?: number;
}

export interface LeaderFilters {
  status?: LeaderConsumerRelationshipStatus;
  minRating?: number;
  withinDistance?: number;
}

export interface ConsumerStats {
  totalConsumers: number;
  activeConsumers: number;
  totalOrders: number;
  totalAmount: number;
  averageDistance: number;
  topConsumers: Array<{
    consumerId: string;
    orderCount: number;
    totalAmount: number;
  }>;
}

@Injectable()
export class LeaderConsumerRelationshipsService {
  private readonly logger = new Logger(LeaderConsumerRelationshipsService.name);

  constructor(
    @InjectRepository(LeaderConsumerRelationship)
    private relationshipRepository: Repository<LeaderConsumerRelationship>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Invitation)
    private invitationRepository: Repository<Invitation>,
    private distanceCalculationService: DistanceCalculationService,
  ) {}

  /**
   * 從邀請創建關係
   */
  async createFromInvitation(
    invitationId: string,
  ): Promise<LeaderConsumerRelationship> {
    try {
      const invitation = await this.invitationRepository.findOne({
        where: { id: invitationId },
        relations: ['consumer', 'leader'],
      });

      if (!invitation) {
        throw new NotFoundException('邀請不存在');
      }

      if (invitation.status !== InvitationStatus.ACCEPTED) {
        throw new BadRequestException('邀請尚未被接受');
      }

      // 檢查是否已有關係
      const existingRelationship = await this.relationshipRepository.findOne({
        where: {
          leaderId: invitation.leaderId,
          consumerId: invitation.consumerId,
        },
      });

      if (existingRelationship) {
        if (
          existingRelationship.status ===
          LeaderConsumerRelationshipStatus.ACTIVE
        ) {
          throw new ConflictException('關係已存在');
        }
        // 重新激活現有關係
        existingRelationship.status = LeaderConsumerRelationshipStatus.ACTIVE;
        existingRelationship.invitationId = invitationId;
        return this.relationshipRepository.save(existingRelationship);
      }

      // 計算距離
      const distanceCheck =
        await this.distanceCalculationService.checkUsersDistance(
          invitation.leaderId,
          invitation.consumerId,
        );

      if (!distanceCheck.withinLimit) {
        throw new BadRequestException(
          `距離超過限制: ${distanceCheck.distanceKm}公里 > ${distanceCheck.maxDistanceKm}公里`,
        );
      }

      // 創建新關係
      const relationship = this.relationshipRepository.create({
        leaderId: invitation.leaderId,
        consumerId: invitation.consumerId,
        status: LeaderConsumerRelationshipStatus.ACTIVE,
        distanceKm: distanceCheck.distanceKm,
        invitationId,
        totalOrders: 0,
        totalAmount: 0,
      });

      return this.relationshipRepository.save(relationship);
    } catch (error) {
      this.logger.error(`從邀請創建關係失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取團購主的消費者列表
   */
  async getConsumersByLeader(
    leaderId: string,
    filters?: ConsumerFilters,
  ): Promise<ConsumerWithStats[]> {
    try {
      // 驗證團購主存在
      const leader = await this.userRepository.findOne({
        where: { id: leaderId, role: UserRole.LEADER },
      });

      if (!leader) {
        throw new NotFoundException('團購主不存在');
      }

      // 構建查詢條件
      const query = this.relationshipRepository
        .createQueryBuilder('rel')
        .leftJoinAndSelect('rel.consumer', 'consumer')
        .leftJoinAndSelect('consumer.consumerProfile', 'consumerProfile')
        .where('rel.leaderId = :leaderId', { leaderId });

      if (filters?.status) {
        query.andWhere('rel.status = :status', { status: filters.status });
      }

      if (filters?.minOrders) {
        query.andWhere('rel.totalOrders >= :minOrders', {
          minOrders: filters.minOrders,
        });
      }

      if (filters?.minAmount) {
        query.andWhere('rel.totalAmount >= :minAmount', {
          minAmount: filters.minAmount,
        });
      }

      const relationships = await query
        .orderBy('rel.lastOrderAt', 'DESC', 'NULLS LAST')
        .addOrderBy('rel.createdAt', 'DESC')
        .getMany();

      // 應用距離篩選
      let filteredRelationships = relationships;

      if (filters?.withinDistance) {
        const leaderLocation = {
          latitude: leader.leaderProfile?.latitude || 0,
          longitude: leader.leaderProfile?.longitude || 0,
        };

        filteredRelationships = [];
        for (const rel of relationships) {
          if (!rel.consumer?.consumerProfile) continue;

          const distanceKm = this.distanceCalculationService.calculateDistance(
            leaderLocation.latitude,
            leaderLocation.longitude,
            rel.consumer.consumerProfile.latitude,
            rel.consumer.consumerProfile.longitude,
          );

          if (distanceKm <= filters.withinDistance) {
            filteredRelationships.push(rel);
          }
        }
      }

      // 轉換為 ConsumerWithStats 格式
      return filteredRelationships.map((rel) => ({
        consumer: rel.consumer,
        relationship: rel,
        totalOrders: rel.totalOrders,
        totalAmount: rel.totalAmount,
        lastOrderAt: rel.lastOrderAt,
        distanceKm: rel.distanceKm || 0,
      }));
    } catch (error) {
      this.logger.error(`獲取消費者列表失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取消費者的團購主列表
   */
  async getLeadersByConsumer(
    consumerId: string,
    filters?: LeaderFilters,
  ): Promise<LeaderWithStats[]> {
    try {
      // 驗證消費者存在
      const consumer = await this.userRepository.findOne({
        where: { id: consumerId, role: UserRole.CONSUMER },
      });

      if (!consumer) {
        throw new NotFoundException('消費者不存在');
      }

      // 構建查詢條件
      const query = this.relationshipRepository
        .createQueryBuilder('rel')
        .leftJoinAndSelect('rel.leader', 'leader')
        .leftJoinAndSelect('leader.leaderProfile', 'leaderProfile')
        .where('rel.consumerId = :consumerId', { consumerId })
        .andWhere('rel.status = :status', {
          status: LeaderConsumerRelationshipStatus.ACTIVE,
        });

      if (filters?.minRating) {
        query.andWhere('leaderProfile.rating >= :minRating', {
          minRating: filters.minRating,
        });
      }

      const relationships = await query
        .orderBy('rel.lastOrderAt', 'DESC', 'NULLS LAST')
        .addOrderBy('rel.createdAt', 'DESC')
        .getMany();

      // 應用距離篩選
      let filteredRelationships = relationships;

      if (filters?.withinDistance && consumer.consumerProfile) {
        const consumerLocation = {
          latitude: consumer.consumerProfile.latitude,
          longitude: consumer.consumerProfile.longitude,
        };

        filteredRelationships = [];
        for (const rel of relationships) {
          if (!rel.leader?.leaderProfile) continue;

          const distanceKm = this.distanceCalculationService.calculateDistance(
            consumerLocation.latitude,
            consumerLocation.longitude,
            rel.leader.leaderProfile.latitude,
            rel.leader.leaderProfile.longitude,
          );

          if (distanceKm <= filters.withinDistance) {
            filteredRelationships.push(rel);
          }
        }
      }

      // 轉換為 LeaderWithStats 格式
      return filteredRelationships.map((rel) => ({
        leader: rel.leader,
        relationship: rel,
        totalOrders: rel.totalOrders,
        totalAmount: rel.totalAmount,
        lastOrderAt: rel.lastOrderAt,
        distanceKm: rel.distanceKm || 0,
      }));
    } catch (error) {
      this.logger.error(`獲取團購主列表失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 更新關係狀態
   */
  async updateRelationshipStatus(
    relationshipId: string,
    leaderId: string,
    status: LeaderConsumerRelationshipStatus,
    reason?: string,
  ): Promise<LeaderConsumerRelationship> {
    try {
      const relationship = await this.relationshipRepository.findOne({
        where: { id: relationshipId, leaderId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在或沒有權限');
      }

      relationship.status = status;
      if (reason) {
        // 可以在這裡添加備註欄位
      }

      return this.relationshipRepository.save(relationship);
    } catch (error) {
      this.logger.error(`更新關係狀態失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 檢查消費者距離
   */
  async checkConsumerDistance(
    leaderId: string,
    consumerId: string,
  ): Promise<{ distanceKm: number; withinLimit: boolean }> {
    try {
      return await this.distanceCalculationService.checkUsersDistance(
        leaderId,
        consumerId,
      );
    } catch (error) {
      this.logger.error(`檢查消費者距離失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取關係統計
   */
  async getRelationshipStats(leaderId: string): Promise<ConsumerStats> {
    try {
      // 驗證團購主存在
      const leader = await this.userRepository.findOne({
        where: { id: leaderId, role: UserRole.LEADER },
      });

      if (!leader) {
        throw new NotFoundException('團購主不存在');
      }

      // 獲取所有關係
      const relationships = await this.relationshipRepository.find({
        where: { leaderId },
        relations: ['consumer'],
      });

      // 計算統計數據
      const activeRelationships = relationships.filter(
        (rel) => rel.status === LeaderConsumerRelationshipStatus.ACTIVE,
      );

      const totalOrders = activeRelationships.reduce(
        (sum, rel) => sum + rel.totalOrders,
        0,
      );
      const totalAmount = activeRelationships.reduce(
        (sum, rel) => sum + rel.totalAmount,
        0,
      );

      // 計算平均距離
      const distances = activeRelationships
        .filter((rel) => rel.distanceKm !== null)
        .map((rel) => rel.distanceKm);
      const averageDistance =
        distances.length > 0
          ? distances.reduce((sum, dist) => sum + dist, 0) / distances.length
          : 0;

      // 統計頂級消費者
      const consumerStats = new Map<
        string,
        { orderCount: number; totalAmount: number }
      >();

      for (const rel of activeRelationships) {
        const stats = consumerStats.get(rel.consumerId) || {
          orderCount: 0,
          totalAmount: 0,
        };
        stats.orderCount += rel.totalOrders;
        stats.totalAmount += rel.totalAmount;
        consumerStats.set(rel.consumerId, stats);
      }

      const topConsumers = Array.from(consumerStats.entries())
        .map(([consumerId, stats]) => ({
          consumerId,
          orderCount: stats.orderCount,
          totalAmount: stats.totalAmount,
        }))
        .sort((a, b) => b.orderCount - a.orderCount)
        .slice(0, 10);

      return {
        totalConsumers: relationships.length,
        activeConsumers: activeRelationships.length,
        totalOrders,
        totalAmount,
        averageDistance: parseFloat(averageDistance.toFixed(2)),
        topConsumers,
      };
    } catch (error) {
      this.logger.error(`獲取關係統計失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 搜尋消費者
   */
  async searchConsumers(
    leaderId: string,
    filters?: {
      name?: string;
      email?: string;
      phone?: string;
      maxDistance?: number;
    },
  ): Promise<
    Array<{
      consumer: User;
      distanceKm: number;
      existingRelationship?: LeaderConsumerRelationship;
    }>
  > {
    try {
      // 獲取團購主位置
      const leader = await this.userRepository.findOne({
        where: { id: leaderId },
        relations: ['leaderProfile'],
      });

      if (!leader || !leader.leaderProfile) {
        throw new NotFoundException('團購主位置資訊不完整');
      }

      const leaderLocation = {
        latitude: leader.leaderProfile.latitude,
        longitude: leader.leaderProfile.longitude,
      };

      // 獲取範圍內的消費者
      const maxDistance = filters?.maxDistance || 5; // 預設5公里
      const consumersWithDistance =
        await this.distanceCalculationService.getUsersWithinRadius(
          leaderLocation,
          maxDistance,
          UserRole.CONSUMER,
        );

      // 應用其他篩選條件
      let filteredConsumers = consumersWithDistance;

      if (filters?.name) {
        filteredConsumers = filteredConsumers.filter((item) =>
          item.user.consumerProfile?.name
            ?.toLowerCase()
            .includes(filters.name!.toLowerCase()),
        );
      }

      if (filters?.email) {
        filteredConsumers = filteredConsumers.filter((item) =>
          item.user.email?.toLowerCase().includes(filters.email!.toLowerCase()),
        );
      }

      if (filters?.phone) {
        filteredConsumers = filteredConsumers.filter((item) =>
          item.user.phone?.includes(filters.phone!),
        );
      }

      // 獲取現有關系列表
      const existingRelationships = await this.relationshipRepository.find({
        where: { leaderId },
      });

      const relationshipMap = new Map(
        existingRelationships.map((rel) => [rel.consumerId, rel]),
      );

      // 返回結果
      return filteredConsumers.map((item) => ({
        consumer: item.user,
        distanceKm: item.distanceKm,
        existingRelationship: relationshipMap.get(item.user.id),
      }));
    } catch (error) {
      this.logger.error(`搜尋消費者失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 刪除關係
   */
  async deleteRelationship(
    relationshipId: string,
    leaderId: string,
  ): Promise<void> {
    try {
      const relationship = await this.relationshipRepository.findOne({
        where: { id: relationshipId, leaderId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在或沒有權限');
      }

      await this.relationshipRepository.remove(relationship);
    } catch (error) {
      this.logger.error(`刪除關係失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 更新訂單統計
   */
  async updateOrderStats(
    relationshipId: string,
    orderAmount: number,
  ): Promise<LeaderConsumerRelationship> {
    try {
      const relationship = await this.relationshipRepository.findOne({
        where: { id: relationshipId },
      });

      if (!relationship) {
        throw new NotFoundException('關係不存在');
      }

      relationship.totalOrders += 1;
      relationship.totalAmount += orderAmount;
      relationship.lastOrderAt = new Date();

      return this.relationshipRepository.save(relationship);
    } catch (error) {
      this.logger.error(`更新訂單統計失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 批量更新關係狀態
   */
  async batchUpdateStatus(
    leaderId: string,
    consumerIds: string[],
    status: LeaderConsumerRelationshipStatus,
  ): Promise<number> {
    try {
      const result = await this.relationshipRepository
        .createQueryBuilder()
        .update(LeaderConsumerRelationship)
        .set({ status })
        .where('leaderId = :leaderId', { leaderId })
        .andWhere('consumerId IN (:...consumerIds)', { consumerIds })
        .execute();

      return result.affected || 0;
    } catch (error) {
      this.logger.error(`批量更新狀態失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 導出關係數據
   */
  async exportRelationships(
    leaderId: string,
    format: 'csv' | 'json' = 'json',
  ): Promise<string> {
    try {
      const relationships = await this.relationshipRepository.find({
        where: { leaderId },
        relations: ['consumer'],
      });

      const data = relationships.map((rel) => ({
        消費者ID: rel.consumerId,
        消費者名稱: rel.consumer?.consumerProfile?.name || '未知',
        消費者Email: rel.consumer?.email || '未知',
        關係狀態: rel.status,
        距離公里: rel.distanceKm,
        訂單數量: rel.totalOrders,
        訂單總額: rel.totalAmount,
        最後訂單時間: rel.lastOrderAt?.toISOString() || '無',
        建立時間: rel.createdAt.toISOString(),
      }));

      if (format === 'csv') {
        // 簡單的 CSV 轉換
        const headers = Object.keys(data[0] || {}).join(',');
        const rows = data.map((item) => Object.values(item).join(','));
        return [headers, ...rows].join('\n');
      } else {
        return JSON.stringify(data, null, 2);
      }
    } catch (error) {
      this.logger.error(`導出關係數據失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 直接創建團購主-消費者關係
   */
  async createRelationship(
    leaderId: string,
    consumerId: string,
  ): Promise<LeaderConsumerRelationship> {
    try {
      // 驗證團購主存在
      const leader = await this.userRepository.findOne({
        where: { id: leaderId, role: UserRole.LEADER },
      });

      if (!leader) {
        throw new NotFoundException('團購主不存在');
      }

      // 驗證消費者存在
      const consumer = await this.userRepository.findOne({
        where: { id: consumerId, role: UserRole.CONSUMER },
      });

      if (!consumer) {
        throw new NotFoundException('消費者不存在');
      }

      // 檢查是否已有關係
      const existingRelationship = await this.relationshipRepository.findOne({
        where: {
          leaderId,
          consumerId,
        },
      });

      if (existingRelationship) {
        if (existingRelationship.status === LeaderConsumerRelationshipStatus.ACTIVE) {
          throw new ConflictException('關係已存在');
        }
        // 重新激活現有關係
        existingRelationship.status = LeaderConsumerRelationshipStatus.ACTIVE;
        return this.relationshipRepository.save(existingRelationship);
      }

      // 計算距離
      const distanceCheck = await this.distanceCalculationService.checkUsersDistance(
        leaderId,
        consumerId,
      );

      if (!distanceCheck.withinLimit) {
        throw new BadRequestException(
          `距離超過限制: ${distanceCheck.distanceKm.toFixed(2)}公里 > ${distanceCheck.maxDistanceKm}公里`,
        );
      }

      // 創建新關係
      const relationship = this.relationshipRepository.create({
        leaderId,
        consumerId,
        status: LeaderConsumerRelationshipStatus.ACTIVE,
        distanceKm: distanceCheck.distanceKm,
        totalOrders: 0,
        totalAmount: 0,
      });

      return this.relationshipRepository.save(relationship);
    } catch (error) {
      this.logger.error(`創建關係失敗: ${error.message}`, error.stack);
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
    totalOrders: number;
    totalAmount: number;
    averageDistance: number;
    topLeaders: Array<{
      leaderId: string;
      consumerCount: number;
      totalOrders: number;
      totalAmount: number;
    }>;
    topConsumers: Array<{
      consumerId: string;
      orderCount: number;
      totalAmount: number;
    }>;
    recentRelationships: Array<{
      id: string;
      leaderId: string;
      consumerId: string;
      status: string;
      createdAt: Date;
    }>;
  }> {
    try {
      // 獲取總關係數
      const totalRelationships = await this.relationshipRepository.count();

      // 獲取活躍關係數
      const activeRelationships = await this.relationshipRepository.count({
        where: { status: LeaderConsumerRelationshipStatus.ACTIVE },
      });

      // 獲取待處理關係數
      const pendingRelationships = await this.relationshipRepository.count({
        where: { status: LeaderConsumerRelationshipStatus.INACTIVE },
      });

      // 獲取總訂單數和總金額
      const statsQuery = await this.relationshipRepository
        .createQueryBuilder('rel')
        .select('SUM(rel.totalOrders)', 'totalOrders')
        .addSelect('SUM(rel.totalAmount)', 'totalAmount')
        .addSelect('AVG(rel.distanceKm)', 'averageDistance')
        .getRawOne();

      // 獲取頂級團購主
      const topLeaders = await this.relationshipRepository
        .createQueryBuilder('rel')
        .select('rel.leaderId', 'leaderId')
        .addSelect('COUNT(rel.id)', 'consumerCount')
        .addSelect('SUM(rel.totalOrders)', 'totalOrders')
        .addSelect('SUM(rel.totalAmount)', 'totalAmount')
        .groupBy('rel.leaderId')
        .orderBy('consumerCount', 'DESC')
        .limit(10)
        .getRawMany();

      // 獲取頂級消費者
      const topConsumers = await this.relationshipRepository
        .createQueryBuilder('rel')
        .select('rel.consumerId', 'consumerId')
        .addSelect('SUM(rel.totalOrders)', 'orderCount')
        .addSelect('SUM(rel.totalAmount)', 'totalAmount')
        .groupBy('rel.consumerId')
        .orderBy('orderCount', 'DESC')
        .limit(10)
        .getRawMany();

      // 獲取最近關係
      const recentRelationships = await this.relationshipRepository.find({
        order: { createdAt: 'DESC' },
        take: 20,
        select: ['id', 'leaderId', 'consumerId', 'status', 'createdAt'],
      });

      return {
        totalRelationships,
        activeRelationships,
        pendingRelationships,
        totalOrders: parseInt(statsQuery.totalOrders) || 0,
        totalAmount: parseFloat(statsQuery.totalAmount) || 0,
        averageDistance: parseFloat(statsQuery.averageDistance) || 0,
        topLeaders: topLeaders.map((l) => ({
          leaderId: l.leaderId,
          consumerCount: parseInt(l.consumerCount),
          totalOrders: parseInt(l.totalOrders) || 0,
          totalAmount: parseFloat(l.totalAmount) || 0,
        })),
        topConsumers: topConsumers.map((c) => ({
          consumerId: c.consumerId,
          orderCount: parseInt(c.orderCount),
          totalAmount: parseFloat(c.totalAmount) || 0,
        })),
        recentRelationships,
      };
    } catch (error) {
      this.logger.error(`獲取管理員儀表板數據失敗: ${error.message}`, error.stack);
      throw error;
    }
  }
}
