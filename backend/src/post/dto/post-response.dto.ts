import { ApiProperty } from '@nestjs/swagger';

export class PostAuthorDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'vietduc' })
  username: string;

  @ApiProperty({ example: 'Đoàn Việt Đức' })
  full_name: string | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg' })
  avatar_url: string | null;
}

export class PostItemDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Hôm nay trời đẹp!' })
  caption: string | null;

  @ApiProperty({ example: 'https://example.com/photo.jpg' })
  image_url: string | null;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: '2026-11-01T10:00:00Z' })
  created_at: Date | null;

  @ApiProperty({ type: PostAuthorDto })
  user: PostAuthorDto;

  @ApiProperty({ example: 42 })
  likesCount: number;

  @ApiProperty({ example: 5 })
  commentsCount: number;

  @ApiProperty({ example: ['travel', 'vietnam'] })
  hashtags: string[];

  @ApiProperty({ example: false })
  isLiked?: boolean;
}
