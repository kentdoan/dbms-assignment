import { ApiProperty } from '@nestjs/swagger';

export class LikeResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Đã thích bài viết thành công' })
  message: string;
}

export class LikedUserDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'vietduc' })
  username: string;

  @ApiProperty({ example: 'Đoàn Việt Đức' })
  full_name: string | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg' })
  avatar_url: string | null;
}
