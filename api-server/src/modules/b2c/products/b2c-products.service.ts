import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { B2cProduct, ProductStatus } from '../entities/b2c-product.entity';
import { B2cPriceTier } from '../entities/b2c-price-tier.entity';
import { B2bProduct } from '../../b2b/entities';

@Injectable()
export class B2cProductsService {
  constructor(
    @InjectRepository(B2cProduct)
    private productsRepository: Repository<B2cProduct>,
    @InjectRepository(B2cPriceTier)
    private priceTiersRepository: Repository<B2cPriceTier>,
    @InjectRepository(B2bProduct)
    private b2bProductsRepository: Repository<B2bProduct>,
  ) {}

  async create(
    leaderId: string,
    data: Partial<B2cProduct>,
  ): Promise<B2cProduct> {
    if (data.sourceB2bProductId) {
      const b2bProduct = await this.b2bProductsRepository.findOne({
        where: { id: data.sourceB2bProductId },
      });
      if (!b2bProduct) {
        throw new NotFoundException('Source B2B product not found');
      }
    }

    const product = this.productsRepository.create({
      ...data,
      leaderId,
      status: ProductStatus.DRAFT,
    });
    return this.productsRepository.save(product);
  }

  async findAll(filters?: {
    leaderId?: string;
    status?: ProductStatus;
  }): Promise<B2cProduct[]> {
    const query = this.productsRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.leader', 'leader');

    if (filters?.leaderId) {
      query.andWhere('product.leaderId = :leaderId', {
        leaderId: filters.leaderId,
      });
    }

    if (filters?.status) {
      query.andWhere('product.status = :status', { status: filters.status });
    }

    return query.orderBy('product.createdAt', 'DESC').getMany();
  }

  async findActive(): Promise<B2cProduct[]> {
    return this.productsRepository.find({
      where: { status: ProductStatus.ACTIVE },
      relations: ['leader'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<B2cProduct> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['leader'],
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async findByLeader(leaderId: string): Promise<B2cProduct[]> {
    return this.productsRepository.find({
      where: { leaderId },
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    leaderId: string,
    data: Partial<B2cProduct>,
  ): Promise<B2cProduct> {
    const product = await this.findOne(id);

    if (product.leaderId !== leaderId) {
      throw new ForbiddenException('You can only update your own products');
    }

    Object.assign(product, data);
    return this.productsRepository.save(product);
  }

  async delete(id: string, leaderId: string): Promise<void> {
    const product = await this.findOne(id);

    if (product.leaderId !== leaderId) {
      throw new ForbiddenException('You can only delete your own products');
    }

    await this.productsRepository.remove(product);
  }

  async addPriceTier(
    productId: string,
    minQuantity: number,
    tierPrice: number,
  ): Promise<B2cPriceTier> {
    const tier = this.priceTiersRepository.create({
      productId,
      minQuantity,
      tierPrice,
    });
    return this.priceTiersRepository.save(tier);
  }

  async getPriceTiers(productId: string): Promise<B2cPriceTier[]> {
    return this.priceTiersRepository.find({
      where: { productId },
      order: { minQuantity: 'ASC' },
    });
  }

  async findNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 5,
  ): Promise<any[]> {
    const products = await this.productsRepository.find({
      where: { status: ProductStatus.ACTIVE },
      relations: ['leader'],
    });

    const leaderIds = [...new Set(products.map((p) => p.leaderId))];

    const results: any[] = [];

    for (const product of products) {
      const leader = product.leader;
      if (!leader) continue;

      const distance = this.calculateDistance(latitude, longitude, 0, 0);

      results.push({
        ...product,
        leaderLatitude: 0,
        leaderLongitude: 0,
        distanceKm: distance,
      });
    }

    return results
      .filter((p) => p.distanceKm <= radiusKm)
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
