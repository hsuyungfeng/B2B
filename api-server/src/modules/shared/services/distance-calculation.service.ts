import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities';
import { UserRole } from '../../users/entities/user-role.enum';

export interface UserWithDistance {
  userId: string;
  distanceKm: number;
  user: User;
}

export interface DistanceCheckResult {
  distanceKm: number;
  withinLimit: boolean;
  maxDistanceKm: number;
}

@Injectable()
export class DistanceCalculationService {
  private readonly logger = new Logger(DistanceCalculationService.name);
  private readonly EARTH_RADIUS_KM = 6371;

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * 計算兩點之間的距離 (Haversine formula)
   * @param lat1 緯度1
   * @param lon1 經度1
   * @param lat2 緯度2
   * @param lon2 經度2
   * @returns 距離 (公里)
   */
  calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const dLat = this.degreesToRadians(lat2 - lat1);
    const dLon = this.degreesToRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.degreesToRadians(lat1)) *
        Math.cos(this.degreesToRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return this.EARTH_RADIUS_KM * c;
  }

  /**
   * 檢查是否在範圍內
   * @param distanceKm 實際距離
   * @param maxDistanceKm 最大允許距離 (預設5公里)
   * @returns 是否在範圍內
   */
  isWithinDistance(distanceKm: number, maxDistanceKm: number = 5): boolean {
    return distanceKm <= maxDistanceKm;
  }

  /**
   * 檢查兩個用戶之間的距離
   * @param user1Id 用戶1 ID
   * @param user2Id 用戶2 ID
   * @param maxDistanceKm 最大允許距離
   * @returns 距離檢查結果
   */
  async checkUsersDistance(
    user1Id: string,
    user2Id: string,
    maxDistanceKm: number = 5,
  ): Promise<DistanceCheckResult> {
    try {
      const [user1, user2] = await Promise.all([
        this.userRepository.findOne({
          where: { id: user1Id },
          relations: ['leaderProfile', 'consumerProfile'],
        }),
        this.userRepository.findOne({
          where: { id: user2Id },
          relations: ['leaderProfile', 'consumerProfile'],
        }),
      ]);

      if (!user1 || !user2) {
        throw new Error('用戶不存在');
      }

      const location1 = this.getUserLocation(user1);
      const location2 = this.getUserLocation(user2);

      if (!location1 || !location2) {
        throw new Error('用戶位置資訊不完整');
      }

      const distanceKm = this.calculateDistance(
        location1.latitude,
        location1.longitude,
        location2.latitude,
        location2.longitude,
      );

      return {
        distanceKm: parseFloat(distanceKm.toFixed(2)),
        withinLimit: this.isWithinDistance(distanceKm, maxDistanceKm),
        maxDistanceKm,
      };
    } catch (error) {
      this.logger.error(`檢查用戶距離失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 獲取範圍內的用戶
   * @param center 中心點座標
   * @param radiusKm 半徑 (公里)
   * @param userType 用戶類型
   * @returns 範圍內的用戶列表
   */
  async getUsersWithinRadius(
    center: { latitude: number; longitude: number },
    radiusKm: number,
    userType: UserRole,
  ): Promise<UserWithDistance[]> {
    try {
      const users = await this.userRepository.find({
        where: { role: userType },
        relations: ['leaderProfile', 'consumerProfile'],
      });

      const usersWithDistance: UserWithDistance[] = [];

      for (const user of users) {
        const location = this.getUserLocation(user);
        if (!location) continue;

        const distanceKm = this.calculateDistance(
          center.latitude,
          center.longitude,
          location.latitude,
          location.longitude,
        );

        if (distanceKm <= radiusKm) {
          usersWithDistance.push({
            userId: user.id,
            distanceKm: parseFloat(distanceKm.toFixed(2)),
            user,
          });
        }
      }

      // 按距離排序
      return usersWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);
    } catch (error) {
      this.logger.error(`獲取範圍內用戶失敗: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * 批量計算距離
   * @param points 點位列表
   * @param target 目標點位
   * @returns 距離列表
   */
  calculateDistancesBatch(
    points: Array<{ latitude: number; longitude: number }>,
    target: { latitude: number; longitude: number },
  ): number[] {
    return points.map((point) =>
      this.calculateDistance(
        target.latitude,
        target.longitude,
        point.latitude,
        point.longitude,
      ),
    );
  }

  /**
   * 驗證用戶位置是否有效
   * @param user 用戶
   * @returns 位置是否有效
   */
  validateUserLocation(user: User): boolean {
    const location = this.getUserLocation(user);
    if (!location) return false;

    return (
      this.isValidLatitude(location.latitude) &&
      this.isValidLongitude(location.longitude)
    );
  }

  /**
   * 獲取用戶位置
   * @param user 用戶
   * @returns 位置資訊或 null
   */
  private getUserLocation(
    user: User,
  ): { latitude: number; longitude: number } | null {
    if (user.role === UserRole.LEADER && user.leaderProfile) {
      return {
        latitude: user.leaderProfile.latitude,
        longitude: user.leaderProfile.longitude,
      };
    } else if (user.role === UserRole.CONSUMER && user.consumerProfile) {
      return {
        latitude: user.consumerProfile.latitude,
        longitude: user.consumerProfile.longitude,
      };
    }
    return null;
  }

  /**
   * 角度轉弧度
   * @param degrees 角度
   * @returns 弧度
   */
  private degreesToRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * 驗證緯度是否有效
   * @param latitude 緯度
   * @returns 是否有效
   */
  private isValidLatitude(latitude: number): boolean {
    return latitude >= -90 && latitude <= 90;
  }

  /**
   * 驗證經度是否有效
   * @param longitude 經度
   * @returns 是否有效
   */
  private isValidLongitude(longitude: number): boolean {
    return longitude >= -180 && longitude <= 180;
  }

  /**
   * 格式化距離顯示
   * @param distanceKm 距離 (公里)
   * @returns 格式化字串
   */
  formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)} 公尺`;
    }
    return `${distanceKm.toFixed(1)} 公里`;
  }

  /**
   * 計算多邊形區域內的中心點
   * @param points 點位列表
   * @returns 中心點
   */
  calculateCenterPoint(
    points: Array<{ latitude: number; longitude: number }>,
  ): { latitude: number; longitude: number } {
    if (points.length === 0) {
      throw new Error('點位列表不能為空');
    }

    const sum = points.reduce(
      (acc, point) => ({
        latitude: acc.latitude + point.latitude,
        longitude: acc.longitude + point.longitude,
      }),
      { latitude: 0, longitude: 0 },
    );

    return {
      latitude: sum.latitude / points.length,
      longitude: sum.longitude / points.length,
    };
  }
}
