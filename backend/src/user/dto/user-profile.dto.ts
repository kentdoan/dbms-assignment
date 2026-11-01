import { ApiProperty } from '@nestjs/swagger';

export class UserProfileDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'vietduc' })
  username: string;

  @ApiProperty({ example: 'Đoàn Việt Đức', nullable: true })
  full_name: string | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', nullable: true })
  avatar_url: string | null;

  @ApiProperty({ example: 'Backend developer', nullable: true })
  bio: string | null;

  @ApiProperty({ example: 12 })
  postsCount: number;

  @ApiProperty({ example: 340 })
  followersCount: number;

  @ApiProperty({ example: 180 })
  followingCount: number;

  @ApiProperty({ example: false })
  isFollowing?: boolean;
}
