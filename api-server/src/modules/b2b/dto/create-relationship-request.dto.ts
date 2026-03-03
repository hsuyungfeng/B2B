import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsUUID } from 'class-validator';

export class CreateRelationshipRequestDto {
  @ApiProperty({ description: '供應商ID' })
  @IsNotEmpty()
  @IsUUID()
  supplierId: string;

  @ApiProperty({ description: '團購主ID' })
  @IsNotEmpty()
  @IsUUID()
  leaderId: string;

  @ApiProperty({ description: '申請訊息', required: false })
  @IsOptional()
  @IsString()
  message?: string;
}
