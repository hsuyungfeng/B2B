import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsString, Min, Max } from 'class-validator';

export class RelationshipFiltersDto {
  @ApiProperty({ description: '最大距離（公里）', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  maxDistance?: number;

  @ApiProperty({ description: '名稱篩選', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: '最低評分', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(5)
  ratingMin?: number;
}
