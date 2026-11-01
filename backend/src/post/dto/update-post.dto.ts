import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdatePostDto {
  @ApiPropertyOptional({ example: 'Caption đã cập nhật!', description: 'Nội dung caption mới' })
  @IsOptional()
  @IsString()
  caption?: string;

  @ApiPropertyOptional({ example: 'https://example.com/updated.jpg', description: 'URL hình ảnh mới' })
  @IsOptional()
  @IsString()
  image_url?: string;
}
