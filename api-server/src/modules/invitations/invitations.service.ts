import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invitation, InvitationStatus } from './entities/invitation.entity';
import { User, UserRole } from '../users/entities';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private invitationsRepository: Repository<Invitation>,
  ) {}

  async create(
    consumerId: string,
    leaderId: string,
    message?: string,
  ): Promise<Invitation> {
    const existing = await this.invitationsRepository.findOne({
      where: { consumerId, leaderId, status: InvitationStatus.PENDING },
    });

    if (existing) {
      throw new ConflictException('Invitation already exists');
    }

    const invitation = this.invitationsRepository.create({
      consumerId,
      leaderId,
      message,
      status: InvitationStatus.PENDING,
    });

    return this.invitationsRepository.save(invitation);
  }

  async findByConsumer(consumerId: string): Promise<Invitation[]> {
    return this.invitationsRepository.find({
      where: { consumerId },
      order: { createdAt: 'DESC' },
    });
  }

  async findByLeader(leaderId: string): Promise<Invitation[]> {
    return this.invitationsRepository.find({
      where: { leaderId },
      order: { createdAt: 'DESC' },
    });
  }

  async respond(
    leaderId: string,
    invitationId: string,
    accepted: boolean,
  ): Promise<Invitation> {
    const invitation = await this.invitationsRepository.findOne({
      where: { id: invitationId, leaderId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    invitation.status = accepted
      ? InvitationStatus.ACCEPTED
      : InvitationStatus.REJECTED;
    invitation.respondedAt = new Date();

    return this.invitationsRepository.save(invitation);
  }

  async searchLeaders(keyword: string): Promise<User[]> {
    return this.invitationsRepository.query(
      `
      SELECT u.* FROM users u
      JOIN leader_profiles lp ON u.id = lp.user_id
      WHERE u.role = 'leader' 
      AND (lp.name ILIKE $1 OR lp.area ILIKE $1)
    `,
      [`%${keyword}%`],
    );
  }
}
