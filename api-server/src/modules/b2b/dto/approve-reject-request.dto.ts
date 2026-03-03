import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ApproveRejectRequestDto {
  @ApiProperty({ description: '備註或原因', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: '拒絕原因', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}
