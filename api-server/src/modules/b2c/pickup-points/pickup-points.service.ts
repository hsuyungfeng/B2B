import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PickupPoint } from '../entities/pickup-point.entity';

@Injectable()
export class PickupPointsService {
  constructor(
    @InjectRepository(PickupPoint)
    private pickupPointsRepository: Repository<PickupPoint>,
  ) {}

  async create(
    leaderId: string,
    data: Partial<PickupPoint>,
  ): Promise<PickupPoint> {
    const pickupPoint = this.pickupPointsRepository.create({
      ...data,
      leaderId,
    });
    return this.pickupPointsRepository.save(pickupPoint);
  }

  async findAll(leaderId?: string): Promise<PickupPoint[]> {
    const where = leaderId ? { leaderId } : {};
    return this.pickupPointsRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findByLeader(leaderId: string): Promise<PickupPoint[]> {
    return this.pickupPointsRepository.find({
      where: { leaderId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PickupPoint> {
    const pickupPoint = await this.pickupPointsRepository.findOne({
      where: { id },
    });
    if (!pickupPoint) {
      throw new NotFoundException('Pickup point not found');
    }
    return pickupPoint;
  }

  async update(
    id: string,
    leaderId: string,
    data: Partial<PickupPoint>,
  ): Promise<PickupPoint> {
    const pickupPoint = await this.findOne(id);

    if (pickupPoint.leaderId !== leaderId) {
      throw new ForbiddenException(
        'You can only update your own pickup points',
      );
    }

    Object.assign(pickupPoint, data);
    return this.pickupPointsRepository.save(pickupPoint);
  }

  async delete(id: string, leaderId: string): Promise<void> {
    const pickupPoint = await this.findOne(id);

    if (pickupPoint.leaderId !== leaderId) {
      throw new ForbiddenException(
        'You can only delete your own pickup points',
      );
    }

    await this.pickupPointsRepository.remove(pickupPoint);
  }

  async findNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 5,
  ): Promise<any[]> {
    const points = await this.pickupPointsRepository.find();

    return points
      .map((point) => {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          Number(point.latitude),
          Number(point.longitude),
        );
        return { ...point, distanceKm: distance };
      })
      .filter((point) => point.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}
