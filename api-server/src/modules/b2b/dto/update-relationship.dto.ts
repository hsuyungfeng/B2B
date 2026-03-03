import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class UpdateRelationshipDto {
  @ApiProperty({ description: '備註', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: '是否需要審核', required: false })
  @IsOptional()
  @IsBoolean()
  requiresApproval?: boolean;
}
