import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { B2bProduct, ProductStatus } from '../entities/b2b-product.entity';
import { B2bPriceTier } from '../entities/b2b-price-tier.entity';

@Injectable()
export class B2bProductsService {
  constructor(
    @InjectRepository(B2bProduct)
    private productsRepository: Repository<B2bProduct>,
    @InjectRepository(B2bPriceTier)
    private priceTiersRepository: Repository<B2bPriceTier>,
  ) {}

  async create(
    supplierId: string,
    data: Partial<B2bProduct>,
  ): Promise<B2bProduct> {
    const product = this.productsRepository.create({
      ...data,
      supplierId,
      status: ProductStatus.DRAFT,
    });
    return this.productsRepository.save(product);
  }

  async findAll(supplierId?: string): Promise<B2bProduct[]> {
    const where = supplierId ? { supplierId } : {};
    return this.productsRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findActive(): Promise<B2bProduct[]> {
    return this.productsRepository.find({
      where: { status: ProductStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<B2bProduct> {
    const product = await this.productsRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async findBySupplier(supplierId: string): Promise<B2bProduct[]> {
    return this.productsRepository.find({
      where: { supplierId },
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    supplierId: string,
    data: Partial<B2bProduct>,
  ): Promise<B2bProduct> {
    const product = await this.findOne(id);

    if (product.supplierId !== supplierId) {
      throw new ForbiddenException('You can only update your own products');
    }

    Object.assign(product, data);
    return this.productsRepository.save(product);
  }

  async delete(id: string, supplierId: string): Promise<void> {
    const product = await this.findOne(id);

    if (product.supplierId !== supplierId) {
      throw new ForbiddenException('You can only delete your own products');
    }

    await this.productsRepository.remove(product);
  }

  async addPriceTier(
    productId: string,
    minQuantity: number,
    tierPrice: number,
  ): Promise<B2bPriceTier> {
    const tier = this.priceTiersRepository.create({
      productId,
      minQuantity,
      tierPrice,
    });
    return this.priceTiersRepository.save(tier);
  }

  async getPriceTiers(productId: string): Promise<B2bPriceTier[]> {
    return this.priceTiersRepository.find({
      where: { productId },
      order: { minQuantity: 'ASC' },
    });
  }
}
