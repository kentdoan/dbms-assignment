import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({ example: 'banned', enum: ['active', 'banned'], description: 'Trạng thái mới của tài khoản' })
  @IsEnum(['active', 'banned'], { message: 'Trạng thái phải là active hoặc banned' })
  @IsNotEmpty()
  status: 'active' | 'banned';
}

export class UpdatePostStatusDto {
  @ApiProperty({ example: 'banned', enum: ['active', 'banned'], description: 'Trạng thái mới của bài viết' })
  @IsEnum(['active', 'banned'], { message: 'Trạng thái phải là active hoặc banned' })
  @IsNotEmpty()
  status: 'active' | 'banned';
}

export class AnalyticsOverviewDto {
  @ApiProperty({ example: 1250, description: 'Tổng số người dùng' })
  totalUsers: number;

  @ApiProperty({ example: 4500, description: 'Tổng số bài viết' })
  totalPosts: number;

  @ApiProperty({ example: 18200, description: 'Tổng số bình luận' })
  totalComments: number;

  @ApiProperty({ example: 95400, description: 'Tổng số lượt thích' })
  totalLikes: number;

  @ApiProperty({ example: 1240, description: 'Số người dùng đang hoạt động' })
  totalActiveUsers: number;

  @ApiProperty({ example: 10, description: 'Số người dùng bị khóa' })
  totalBannedUsers: number;
}
