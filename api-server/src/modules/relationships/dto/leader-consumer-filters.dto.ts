import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { LeaderConsumerRelationshipStatus } from '../entities/leader-consumer-relationship.entity';

export class LeaderConsumerFiltersDto {
  @ApiProperty({
    description: '關係狀態',
    enum: LeaderConsumerRelationshipStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(LeaderConsumerRelationshipStatus)
  status?: LeaderConsumerRelationshipStatus;

  @ApiProperty({ description: '名稱篩選', required: false })
  @IsOptional()
  @IsString()
  name?: string;
}
