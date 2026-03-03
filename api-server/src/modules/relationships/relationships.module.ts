import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities';
import { Invitation } from '../invitations/entities/invitation.entity';
import { LeaderConsumerRelationship } from './entities/leader-consumer-relationship.entity';
import { LeaderConsumerRelationshipsService } from './services/leader-consumer-relationships.service';
import { LeaderConsumerRelationshipsController } from './controllers/leader-consumer-relationships.controller';
import { SharedModule } from '../shared/shared.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LeaderConsumerRelationship, User, Invitation]),
    SharedModule,
  ],
  providers: [LeaderConsumerRelationshipsService],
  controllers: [LeaderConsumerRelationshipsController],
  exports: [LeaderConsumerRelationshipsService],
})
export class RelationshipsModule {}
