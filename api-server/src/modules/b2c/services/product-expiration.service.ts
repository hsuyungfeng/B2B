import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, Between } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { B2cProduct, ProductStatus } from '../entities/b2c-product.entity';
import { B2bProduct } from '../../b2b/entities/b2b-product.entity';

@Injectable()
export class ProductExpirationService {
  private readonly logger = new Logger(ProductExpirationService.name);

  constructor(
    @InjectRepository(B2cProduct)
    private readonly b2cProductRepository: Repository<B2cProduct>,
  ) {}

  /**
   * 檢查並處理過期商品
   * 每小時執行一次
   */
  @Cron(CronExpression.EVERY_HOUR)
  async checkAndHandleExpiredProducts() {
    this.logger.log('開始檢查過期商品...');

    try {
      const now = new Date();

      // 檢查 B2C 商品
      await this.handleExpiredB2cProducts(now);

      this.logger.log('過期商品檢查完成');
    } catch (error) {
      this.logger.error('檢查過期商品時發生錯誤:', error);
    }
  }

  /**
   * 處理過期的 B2C 商品
   */
  private async handleExpiredB2cProducts(now: Date): Promise<void> {
    // 查找已過期但狀態仍為 active 的 B2C 商品
    const expiredProducts = await this.b2cProductRepository.find({
      where: {
        status: ProductStatus.ACTIVE,
        timeEnd: LessThanOrEqual(now),
      },
    });

    if (expiredProducts.length === 0) {
      this.logger.log('沒有找到過期的 B2C 商品');
      return;
    }

    this.logger.log(`找到 ${expiredProducts.length} 個過期的 B2C 商品`);

    // 批量更新狀態為 closed
    for (const product of expiredProducts) {
      product.status = ProductStatus.CLOSED;
      product.updatedAt = new Date();
      this.logger.log(
        `B2C 商品 ${product.id} (${product.title}) 已過期，狀態更新為 closed`,
      );
    }

    await this.b2cProductRepository.save(expiredProducts);
  }

  /**
   * 處理過期的 B2B 商品
   * 注意：由於模組結構限制，此功能需要 B2B 模組實現
   */
  private async handleExpiredB2bProducts(now: Date): Promise<void> {
    this.logger.log('B2B 商品過期檢查需要 B2B 模組實現');
    // 這裡可以調用 B2B 模組的服務來處理
  }

  /**
   * 檢查商品是否達到目標數量並自動截止
   * 每30分鐘執行一次
   */
  @Cron('*/30 * * * *')
  async checkAndAutoCloseReachedGoal() {
    this.logger.log('開始檢查達到目標數量的商品...');

    try {
      const now = new Date();

      // 檢查 B2C 商品
      await this.autoCloseB2cProductsReachedGoal(now);

      this.logger.log('達到目標數量的商品檢查完成');
    } catch (error) {
      this.logger.error('檢查達到目標數量的商品時發生錯誤:', error);
    }
  }

  /**
   * 自動關閉達到目標數量的 B2C 商品
   */
  private async autoCloseB2cProductsReachedGoal(now: Date): Promise<void> {
    // 查找達到目標數量但仍為 active 的 B2C 商品
    const products = await this.b2cProductRepository.find({
      where: {
        status: ProductStatus.ACTIVE,
      },
    });

    const productsToClose = products.filter((product) => {
      // 如果商品有設定 capacity（目標數量）且已訂購數量達到目標
      return product.capacity > 0 && product.totalOrdered >= product.capacity;
    });

    if (productsToClose.length === 0) {
      this.logger.log('沒有找到達到目標數量的 B2C 商品');
      return;
    }

    this.logger.log(`找到 ${productsToClose.length} 個達到目標數量的 B2C 商品`);

    // 批量更新狀態為 closed
    for (const product of productsToClose) {
      product.status = ProductStatus.CLOSED;
      product.timeEnd = now; // 更新截止時間為現在
      product.updatedAt = new Date();
      this.logger.log(
        `B2C 商品 ${product.id} (${product.title}) 已達到目標數量 ${product.capacity}，自動截止`,
      );
    }

    await this.b2cProductRepository.save(productsToClose);
  }

  /**
   * 自動關閉達到目標數量的 B2B 商品
   * 注意：由於模組結構限制，此功能需要 B2B 模組實現
   */
  private async autoCloseB2bProductsReachedGoal(now: Date): Promise<void> {
    this.logger.log('B2B 商品自動關閉需要 B2B 模組實現');
    // 這裡可以調用 B2B 模組的服務來處理
  }

  /**
   * 獲取即將過期的商品（24小時內）
   */
  async getUpcomingExpiringProducts(hours: number = 24): Promise<{
    b2cProducts: B2cProduct[];
    b2bProducts: any[];
  }> {
    const now = new Date();
    const future = new Date(now.getTime() + hours * 60 * 60 * 1000);

    const b2cProducts = await this.b2cProductRepository.find({
      where: {
        status: ProductStatus.ACTIVE,
        timeEnd: Between(now, future),
      },
      order: {
        timeEnd: 'ASC',
      },
    });

    // B2B 商品需要 B2B 模組實現
    const b2bProducts: any[] = [];

    return {
      b2cProducts,
      b2bProducts,
    };
  }

  /**
   * 計算商品剩餘時間（小時）
   */
  calculateTimeRemaining(product: B2cProduct | B2bProduct): {
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
  } {
    if (!product.timeEnd) {
      return {
        hours: 0,
        minutes: 0,
        seconds: 0,
        isExpired: true,
      };
    }

    const now = new Date();
    const endTime = new Date(product.timeEnd);
    const diffMs = endTime.getTime() - now.getTime();

    if (diffMs <= 0) {
      return {
        hours: 0,
        minutes: 0,
        seconds: 0,
        isExpired: true,
      };
    }

    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

    return {
      hours,
      minutes,
      seconds,
      isExpired: false,
    };
  }

  /**
   * 格式化剩餘時間顯示
   */
  formatTimeRemaining(product: B2cProduct | B2bProduct): string {
    const time = this.calculateTimeRemaining(product);

    if (time.isExpired) {
      return '已結束';
    }

    if (time.hours > 24) {
      const days = Math.floor(time.hours / 24);
      const remainingHours = time.hours % 24;
      return `${days}天${remainingHours}小時`;
    }

    if (time.hours > 0) {
      return `${time.hours}小時${time.minutes}分鐘`;
    }

    if (time.minutes > 0) {
      return `${time.minutes}分鐘${time.seconds}秒`;
    }

    return `${time.seconds}秒`;
  }

  /**
   * 檢查商品是否可延長截止時間
   */
  canExtendExpiration(product: B2cProduct | B2bProduct): {
    canExtend: boolean;
    reason?: string;
    maxExtensionDays?: number;
  } {
    const now = new Date();

    // 如果商品已結束，不能延長
    if (product.status === ProductStatus.CLOSED) {
      return {
        canExtend: false,
        reason: '商品已結束，無法延長',
      };
    }

    // 如果商品未設定截止時間，不能延長
    if (!product.timeEnd) {
      return {
        canExtend: false,
        reason: '商品未設定截止時間',
      };
    }

    const endTime = new Date(product.timeEnd);
    const timeDiff = endTime.getTime() - now.getTime();

    // 如果商品已過期，不能延長
    if (timeDiff <= 0) {
      return {
        canExtend: false,
        reason: '商品已過期',
      };
    }

    // 計算最大可延長天數（最多7天）
    const maxExtensionDays = 7;

    return {
      canExtend: true,
      maxExtensionDays,
    };
  }

  /**
   * 延長商品截止時間
   */
  async extendExpiration(
    productId: string,
    productType: 'b2c' | 'b2b',
    extensionDays: number,
  ): Promise<{ success: boolean; message: string }> {
    try {
      // 驗證延長天數
      if (extensionDays < 1 || extensionDays > 7) {
        return {
          success: false,
          message: '延長天數必須在1-7天之間',
        };
      }

      // 目前只支持 B2C 商品
      if (productType !== 'b2c') {
        return {
          success: false,
          message: '目前只支持 B2C 商品的截止時間延長',
        };
      }

      const product = await this.b2cProductRepository.findOne({
        where: { id: productId },
      });

      if (!product) {
        return {
          success: false,
          message: '商品不存在',
        };
      }

      // 檢查是否可以延長
      const canExtend = this.canExtendExpiration(product);
      if (!canExtend.canExtend) {
        return {
          success: false,
          message: canExtend.reason || '無法延長商品截止時間',
        };
      }

      // 計算新的截止時間
      const currentEndTime = new Date(product.timeEnd);
      const newEndTime = new Date(
        currentEndTime.getTime() + extensionDays * 24 * 60 * 60 * 1000,
      );

      // 更新商品
      product.timeEnd = newEndTime;
      product.updatedAt = new Date();

      await this.b2cProductRepository.save(product);

      this.logger.log(
        `B2C 商品 ${productId} 截止時間已延長 ${extensionDays} 天，新的截止時間: ${newEndTime}`,
      );

      return {
        success: true,
        message: `商品截止時間已成功延長 ${extensionDays} 天`,
      };
    } catch (error) {
      this.logger.error('延長商品截止時間時發生錯誤:', error);
      return {
        success: false,
        message: '延長商品截止時間時發生錯誤',
      };
    }
  }
}
