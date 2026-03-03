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

@Injectable()
export class B2bRelationshipsService {
  private readonly logger = new Logger(B2bRelationshipsService.name);

  constructor(
    @InjectRepository(B2bRelationship)
    private relationshipsRepository: Repository<B2bRelationship>,
    @InjectRepository(B2bRelationshipRequest)
    private relationshipRequestRepository: Repository<B2bRelationshipRequest>,
    private distanceCalculationService: DistanceCalculationService,
    private approvalRulesEngine: ApprovalRulesEngine,
  ) {}

  async create(supplierId: string, leaderId: string): Promise<B2bRelationship> {
    const existing = await this.relationshipsRepository.findOne({
      where: { supplierId, leaderId },
    });

    if (existing) {
      if (existing.status === RelationshipStatus.ACTIVE) {
        throw new ConflictException('Relationship already exists');
      }
      existing.status = RelationshipStatus.ACTIVE;
      return this.relationshipsRepository.save(existing);
    }

    const relationship = this.relationshipsRepository.create({
      supplierId,
      leaderId,
      status: RelationshipStatus.ACTIVE,
    });

    return this.relationshipsRepository.save(relationship);
  }

  async findAll(filters?: {
    supplierId?: string;
    leaderId?: string;
    status?: RelationshipStatus;
  }): Promise<B2bRelationship[]> {
    const query = this.relationshipsRepository
      .createQueryBuilder('rel')
      .leftJoinAndSelect('rel.supplier', 'supplier')
      .leftJoinAndSelect('rel.leader', 'leader');

    if (filters?.supplierId) {
      query.andWhere('rel.supplierId = :supplierId', {
        supplierId: filters.supplierId,
      });
    }

    if (filters?.leaderId) {
      query.andWhere('rel.leaderId = :leaderId', {
        leaderId: filters.leaderId,
      });
    }

    if (filters?.status) {
      query.andWhere('rel.status = :status', { status: filters.status });
    }

    return query.orderBy('rel.createdAt', 'DESC').getMany();
  }

  async findBySupplier(supplierId: string): Promise<B2bRelationship[]> {
    return this.relationshipsRepository.find({
      where: { supplierId, status: RelationshipStatus.ACTIVE },
      relations: ['leader'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByLeader(leaderId: string): Promise<B2bRelationship[]> {
    return this.relationshipsRepository.find({
      where: { leaderId, status: RelationshipStatus.ACTIVE },
      relations: ['supplier'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<B2bRelationship> {
    const relationship = await this.relationshipsRepository.findOne({
      where: { id },
      relations: ['supplier', 'leader'],
    });

    if (!relationship) {
      throw new NotFoundException('Relationship not found');
    }

    return relationship;
  }

  async checkRelationship(
    supplierId: string,
    leaderId: string,
  ): Promise<{
    exists: boolean;
    status: RelationshipStatus | null;
  }> {
    const relationship = await this.relationshipsRepository.findOne({
      where: { supplierId, leaderId },
    });

    return {
      exists: !!relationship,
      status: relationship?.status || null,
    };
  }

  async updateStatus(
    id: string,
    userId: string,
    userRole: string,
    status: RelationshipStatus,
  ): Promise<B2bRelationship> {
    const relationship = await this.findOne(id);

    if (userRole === 'supplier' && relationship.supplierId !== userId) {
      throw new ForbiddenException(
        'You can only update your own relationships',
      );
    }

    if (userRole === 'leader' && relationship.leaderId !== userId) {
      throw new ForbiddenException(
        'You can only update your own relationships',
      );
    }

    relationship.status = status;
    return this.relationshipsRepository.save(relationship);
  }

  async deactivate(
    id: string,
    userId: string,
    userRole: string,
  ): Promise<B2bRelationship> {
    const relationship = await this.findOne(id);

    if (userRole === 'supplier' && relationship.supplierId !== userId) {
      throw new ForbiddenException(
        'You can only update your own relationships',
      );
    }

    if (userRole === 'leader' && relationship.leaderId !== userId) {
      throw new ForbiddenException(
        'You can only update your own relationships',
      );
    }

    relationship.status = RelationshipStatus.INACTIVE;
    return this.relationshipsRepository.save(relationship);
  }

  async getSupplierStats(supplierId: string): Promise<{
    totalActive: number;
  }> {
    const relationships = await this.findBySupplier(supplierId);
    return {
      totalActive: relationships.length,
    };
  }

  async getLeaderStats(leaderId: string): Promise<{
    totalActive: number;
  }> {
    const relationships = await this.findByLeader(leaderId);
    return {
      totalActive: relationships.length,
    };
  }
}
