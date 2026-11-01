import { ApiProperty } from '@nestjs/swagger';

export class TrendingHashtagDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'tech' })
  tag_name: string;

  @ApiProperty({ example: 128, description: 'Số lượng bài viết sử dụng hashtag' })
  postsCount: number;
}

export class UserSuggestionDto {
  @ApiProperty({ example: 3 })
  userId: number;

  @ApiProperty({ example: 'trungnguyen' })
  username: string;

  @ApiProperty({ example: 'Nguyễn Trung Nguyên' })
  full_name: string | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg' })
  avatar_url: string | null;

  @ApiProperty({ example: 4, description: 'Số bạn chung theo đồ thị (Mutual connections)' })
  mutualFollowersCount: number;
}
