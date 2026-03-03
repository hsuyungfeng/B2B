import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities';
import { B2bRelationshipRequest } from '../b2b/entities/b2b-relationship-request.entity';
import { DistanceCalculationService } from './services/distance-calculation.service';
import { ApprovalRulesEngine } from './services/approval-rules-engine.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, B2bRelationshipRequest])],
  providers: [DistanceCalculationService, ApprovalRulesEngine],
  exports: [DistanceCalculationService, ApprovalRulesEngine],
})
export class SharedModule {}
