import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsEnum,
} from 'class-validator';
import { LeaderConsumerRelationshipStatus } from '../entities/leader-consumer-relationship.entity';

export class CreateLeaderConsumerRelationshipDto {
  @ApiProperty({ description: '消費者ID' })
  @IsNotEmpty()
  @IsUUID()
  consumerId: string;

  @ApiProperty({
    description: '關係狀態',
    enum: LeaderConsumerRelationshipStatus,
    default: LeaderConsumerRelationshipStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(LeaderConsumerRelationshipStatus)
  status?: LeaderConsumerRelationshipStatus;

  @ApiProperty({ description: '備註', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
