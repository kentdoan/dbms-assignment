import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { UpdateUserStatusDto, UpdatePostStatusDto, AnalyticsOverviewDto } from './dto/update-status.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getUsers(query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const where: any = {};
    if (query.keyword) {
      where.OR = [
        { email: { contains: query.keyword, mode: 'insensitive' } },
        { user: { username: { contains: query.keyword, mode: 'insensitive' } } },
      ];
    }

    const [total, accounts] = await Promise.all([
      this.prisma.accounts.count({ where }),
      this.prisma.accounts.findMany({
        where,
        include: {
          user: true,
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: accounts.map((acc) => ({
        accountId: acc.id,
        userId: acc.user_id,
        email: acc.email,
        username: acc.user.username,
        fullName: acc.user.full_name,
        role: acc.role,
        status: acc.status,
        createdAt: acc.created_at,
      })),
    };
  }

  async updateUserStatus(accountId: number, dto: UpdateUserStatusDto) {
    const account = await this.prisma.accounts.findUnique({
      where: { id: accountId },
    });
    if (!account) {
      throw new NotFoundException('Không tìm thấy tài khoản');
    }

    const updated = await this.prisma.accounts.update({
      where: { id: accountId },
      data: { status: dto.status },
    });

    return {
      id: updated.id,
      email: updated.email,
      status: updated.status,
      message: `Đã cập nhật trạng thái tài khoản thành ${dto.status}`,
    };
  }

  async getPosts(query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const where: any = {};
    if (query.keyword) {
      where.caption = { contains: query.keyword, mode: 'insensitive' };
    }

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({ where }),
      this.prisma.posts.findMany({
        where,
        include: {
          user: {
            select: { id: true, username: true, full_name: true },
          },
          _count: {
            select: { likes: true, comments: true },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: posts,
    };
  }

  async updatePostStatus(postId: number, dto: UpdatePostStatusDto) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    const updated = await this.prisma.posts.update({
      where: { id: postId },
      data: { status: dto.status },
    });

    return {
      id: updated.id,
      status: updated.status,
      message: `Đã cập nhật trạng thái bài viết thành ${dto.status}`,
    };
  }

  async deletePost(postId: number) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    await this.prisma.posts.delete({
      where: { id: postId },
    });

    return { success: true, message: 'Đã xóa bài viết vi phạm vĩnh viễn' };
  }

  async getAnalyticsOverview(): Promise<AnalyticsOverviewDto> {
    const [
      totalUsers,
      totalActiveUsers,
      totalBannedUsers,
      totalPosts,
      totalComments,
      totalLikes,
    ] = await Promise.all([
      this.prisma.accounts.count(),
      this.prisma.accounts.count({ where: { status: 'active' } }),
      this.prisma.accounts.count({ where: { status: 'banned' } }),
      this.prisma.posts.count(),
      this.prisma.comments.count(),
      this.prisma.likes.count(),
    ]);

    return {
      totalUsers,
      totalActiveUsers,
      totalBannedUsers,
      totalPosts,
      totalComments,
      totalLikes,
    };
  }
}
