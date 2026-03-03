import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CancellationRequest,
  CancellationRequestType,
  CancellationRequestStatus,
} from '../entities/cancellation-request.entity';
import { B2cOrder, B2cOrderStatus } from '../entities/b2c-order.entity';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class CancellationService {
  constructor(
    @InjectRepository(CancellationRequest)
    private cancellationRequestRepository: Repository<CancellationRequest>,
    @InjectRepository(B2cOrder)
    private orderRepository: Repository<B2cOrder>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * 創建撤銷申請
   */
  async createCancellationRequest(data: {
    orderId: string;
    userId: string;
    requestType: CancellationRequestType;
    reason?: string;
    proofDocuments?: string[];
  }): Promise<CancellationRequest> {
    // 檢查訂單是否存在
    const order = await this.orderRepository.findOne({
      where: { id: data.orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // 檢查用戶是否有權限
    if (order.consumerId !== data.userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    // 檢查訂單狀態
    if (order.status !== B2cOrderStatus.PENDING) {
      throw new BadRequestException('Only pending orders can be cancelled');
    }

    // 檢查是否已有撤銷申請
    const existingRequest = await this.cancellationRequestRepository.findOne({
      where: {
        orderId: data.orderId,
        status: CancellationRequestStatus.PENDING,
      },
    });

    if (existingRequest) {
      throw new BadRequestException('Cancellation request already exists');
    }

    // 創建撤銷申請
    const cancellationRequest = this.cancellationRequestRepository.create({
      orderId: data.orderId,
      userId: data.userId,
      requestType: data.requestType,
      reason: data.reason,
      proofDocuments: data.proofDocuments,
      status: CancellationRequestStatus.PENDING,
    });

    return await this.cancellationRequestRepository.save(cancellationRequest);
  }

  /**
   * 獲取訂單的撤銷申請
   */
  async getOrderCancellationRequest(
    orderId: string,
  ): Promise<CancellationRequest | null> {
    return await this.cancellationRequestRepository.findOne({
      where: { orderId },
      relations: ['user', 'reviewer'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * 獲取用戶的所有撤銷申請
   */
  async getUserCancellationRequests(
    userId: string,
  ): Promise<CancellationRequest[]> {
    return await this.cancellationRequestRepository.find({
      where: { userId },
      relations: ['order', 'order.product', 'reviewer'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * 獲取團購主需要審核的撤銷申請
   */
  async getLeaderPendingCancellationRequests(
    leaderId: string,
  ): Promise<CancellationRequest[]> {
    // 獲取團購主的所有訂單
    const orders = await this.orderRepository.find({
      where: { leaderId },
      select: ['id'],
    });

    const orderIds = orders.map((order) => order.id);

    if (orderIds.length === 0) {
      return [];
    }

    return await this.cancellationRequestRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.order', 'order')
      .leftJoinAndSelect('order.product', 'product')
      .leftJoinAndSelect('request.user', 'user')
      .where('request.orderId IN (:...orderIds)', { orderIds })
      .andWhere('request.status = :status', {
        status: CancellationRequestStatus.PENDING,
      })
      .andWhere('request.requestType = :type', {
        type: CancellationRequestType.MANUAL,
      })
      .orderBy('request.createdAt', 'DESC')
      .getMany();
  }

  /**
   * 審核撤銷申請（團購主）
   */
  async reviewCancellationRequest(
    requestId: string,
    leaderId: string,
    decision: 'approve' | 'reject',
    reviewNotes?: string,
  ): Promise<CancellationRequest> {
    const request = await this.cancellationRequestRepository.findOne({
      where: { id: requestId },
      relations: ['order'],
    });

    if (!request) {
      throw new NotFoundException('Cancellation request not found');
    }

    // 檢查訂單是否屬於該團購主
    const order = await this.orderRepository.findOne({
      where: { id: request.orderId },
    });

    if (!order || order.leaderId !== leaderId) {
      throw new ForbiddenException('You can only review your own orders');
    }

    // 檢查申請狀態
    if (request.status !== CancellationRequestStatus.PENDING) {
      throw new BadRequestException('Request has already been processed');
    }

    // 檢查申請類型（只有手動申請需要審核）
    if (request.requestType !== CancellationRequestType.MANUAL) {
      throw new BadRequestException('Only manual requests can be reviewed');
    }

    // 更新申請狀態
    request.status =
      decision === 'approve'
        ? CancellationRequestStatus.APPROVED
        : CancellationRequestStatus.REJECTED;
    request.reviewerId = leaderId;
    request.reviewNotes = reviewNotes as string;
    request.reviewedAt = new Date();

    const updatedRequest =
      await this.cancellationRequestRepository.save(request);

    // 如果批准，更新訂單狀態
    if (decision === 'approve') {
      await this.orderRepository.update(
        { id: request.orderId },
        {
          status: B2cOrderStatus.CANCELLED,
          cancellationRequestId: requestId,
        },
      );

      // 更新商品訂購數量
      await this.orderRepository
        .createQueryBuilder()
        .relation(B2cOrder, 'product')
        .of(request.orderId)
        .loadOne()
        .then(async (product) => {
          if (product) {
            // TODO: 修復產品總訂單數更新邏輯
            // await this.orderRepository
            //   .createQueryBuilder()
            //   .update()
            //   .set({ totalOrdered: () => `totalOrdered - ${order.quantity}` })
            //   .where('id = :productId', { productId: product.id })
            //   .execute();
          }
        });
    }

    return updatedRequest;
  }

  /**
   * 處理已批准的撤銷申請
   */
  async processApprovedCancellationRequest(
    requestId: string,
  ): Promise<CancellationRequest> {
    const request = await this.cancellationRequestRepository.findOne({
      where: {
        id: requestId,
        status: CancellationRequestStatus.APPROVED,
      },
    });

    if (!request) {
      throw new NotFoundException('Approved cancellation request not found');
    }

    request.status = CancellationRequestStatus.PROCESSED;
    request.processedAt = new Date();

    return await this.cancellationRequestRepository.save(request);
  }

  /**
   * 獲取撤銷申請統計
   */
  async getCancellationStats(leaderId?: string): Promise<{
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    processed: number;
    auto: number;
    manual: number;
  }> {
    const query =
      this.cancellationRequestRepository.createQueryBuilder('request');

    if (leaderId) {
      query
        .leftJoin('request.order', 'order')
        .where('order.leaderId = :leaderId', { leaderId });
    }

    const requests = await query.getMany();

    return {
      total: requests.length,
      pending: requests.filter(
        (r) => r.status === CancellationRequestStatus.PENDING,
      ).length,
      approved: requests.filter(
        (r) => r.status === CancellationRequestStatus.APPROVED,
      ).length,
      rejected: requests.filter(
        (r) => r.status === CancellationRequestStatus.REJECTED,
      ).length,
      processed: requests.filter(
        (r) => r.status === CancellationRequestStatus.PROCESSED,
      ).length,
      auto: requests.filter(
        (r) => r.requestType === CancellationRequestType.AUTO,
      ).length,
      manual: requests.filter(
        (r) => r.requestType === CancellationRequestType.MANUAL,
      ).length,
    };
  }

  /**
   * 檢查是否可創建手動撤銷申請（超過1小時）
   */
  async canCreateManualCancellationRequest(
    orderId: string,
    userId: string,
  ): Promise<{
    canCreate: boolean;
    reason?: string;
  }> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });

    if (!order) {
      return { canCreate: false, reason: 'Order not found' };
    }

    // 檢查訂單是否屬於該用戶
    if (order.consumerId !== userId) {
      return { canCreate: false, reason: 'Not your order' };
    }

    // 檢查訂單狀態
    if (order.status !== B2cOrderStatus.PENDING) {
      return { canCreate: false, reason: 'Order is not pending' };
    }

    // 檢查是否已超過1小時
    if (order.canCancelUntil && order.canCancelUntil > new Date()) {
      return {
        canCreate: false,
        reason: 'Still within auto-cancellation period',
      };
    }

    // 檢查是否已有撤銷申請
    const existingRequest = await this.cancellationRequestRepository.findOne({
      where: {
        orderId,
        status: CancellationRequestStatus.PENDING,
      },
    });

    if (existingRequest) {
      return {
        canCreate: false,
        reason: 'Cancellation request already exists',
      };
    }

    return { canCreate: true };
  }
}
