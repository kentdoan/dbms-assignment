import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePostDto {
  @ApiProperty({ example: 'Bài viết chia sẻ kiến thức DBMS #dbms #hcmut', description: 'Nội dung caption bài viết' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung caption không được để trống' })
  caption!: string;

  @ApiPropertyOptional({ example: 'https://example.com/photo.jpg', description: 'URL hình ảnh đăng tải' })
  @IsOptional()
  @IsString()
  image_url?: string;

  @ApiPropertyOptional({ example: ['dbms', 'hcmut'], description: 'Danh sách các hashtag gắn kèm' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hashtags?: string[];
}
