import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { LeaderConsumerRelationshipStatus } from '../entities/leader-consumer-relationship.entity';

export class UpdateLeaderConsumerRelationshipDto {
  @ApiProperty({
    description: '關係狀態',
    enum: LeaderConsumerRelationshipStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(LeaderConsumerRelationshipStatus)
  status?: LeaderConsumerRelationshipStatus;

  @ApiProperty({ description: '備註', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
