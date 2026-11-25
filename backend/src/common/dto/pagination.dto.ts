import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Số trang hiện tại (bắt đầu từ 1)', default: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  pageIndex?: number = 1;

  @ApiPropertyOptional({ example: 10, description: 'Số lượng bản ghi trên một trang', default: 10 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  pageSize?: number = 10;

  @ApiPropertyOptional({ example: 'tech', description: 'Từ khóa tìm kiếm' })
  @IsString()
  @IsOptional()
  keyword?: string;

  @ApiPropertyOptional({ example: 'kiemthu', description: 'Thẻ chủ đề cần lọc' })
  @IsString()
  @IsOptional()
  hashtag?: string;
}
