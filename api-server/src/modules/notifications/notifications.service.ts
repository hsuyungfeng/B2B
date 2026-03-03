import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { UserRole } from '../users/entities';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
  ) {}

  async create(data: {
    userId: string;
    userType: UserRole;
    title: string;
    message?: string;
  }): Promise<Notification> {
    const notification = this.notificationsRepository.create(data);
    return this.notificationsRepository.save(notification);
  }

  async findAll(filters?: {
    userId?: string;
    userType?: UserRole;
    isRead?: boolean;
  }): Promise<Notification[]> {
    const query = this.notificationsRepository
      .createQueryBuilder('notification')
      .leftJoinAndSelect('notification.user', 'user');

    if (filters?.userId) {
      query.andWhere('notification.userId = :userId', {
        userId: filters.userId,
      });
    }

    if (filters?.userType) {
      query.andWhere('notification.userType = :userType', {
        userType: filters.userType,
      });
    }

    if (filters?.isRead !== undefined) {
      query.andWhere('notification.isRead = :isRead', {
        isRead: filters.isRead,
      });
    }

    return query.orderBy('notification.createdAt', 'DESC').getMany();
  }

  async findByUser(userId: string): Promise<Notification[]> {
    return this.notificationsRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Notification> {
    const notification = await this.notificationsRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.findOne(id);

    if (notification.userId !== userId) {
      throw new NotFoundException('Notification not found');
    }

    notification.isRead = true;
    return this.notificationsRepository.save(notification);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );
  }

  async delete(id: string, userId: string): Promise<void> {
    const notification = await this.findOne(id);

    if (notification.userId !== userId) {
      throw new NotFoundException('Notification not found');
    }

    await this.notificationsRepository.remove(notification);
  }

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.notificationsRepository.count({
      where: { userId, isRead: false },
    });

    return { count };
  }

  async getStats(userId?: string): Promise<{
    total: number;
    unread: number;
    read: number;
  }> {
    const where = userId ? { userId } : {};

    const [total, unread, read] = await Promise.all([
      this.notificationsRepository.count({ where }),
      this.notificationsRepository.count({
        where: { ...where, isRead: false },
      }),
      this.notificationsRepository.count({ where: { ...where, isRead: true } }),
    ]);

    return { total, unread, read };
  }

  async broadcast(data: {
    userType?: UserRole;
    title: string;
    message?: string;
    userIds?: string[];
  }): Promise<Notification[]> {
    const notifications: Notification[] = [];

    if (data.userIds && data.userIds.length > 0) {
      for (const userId of data.userIds) {
        const notification = await this.create({
          userId,
          userType: data.userType || UserRole.CONSUMER,
          title: data.title,
          message: data.message,
        });
        notifications.push(notification);
      }
    }

    return notifications;
  }
}
