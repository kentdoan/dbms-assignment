import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { UpdateAdminDto } from './dto/update-admin.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private getPagination(query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;

    if (
      !Number.isSafeInteger(pageIndex) ||
      pageIndex < 1 ||
      !Number.isSafeInteger(pageSize) ||
      pageSize < 1
    ) {
      throw new BadRequestException('Thông tin phân trang không hợp lệ');
    }

    const skip = (pageIndex - 1) * pageSize;
    if (!Number.isSafeInteger(skip)) {
      throw new BadRequestException('Thông tin phân trang không hợp lệ');
    }

    return { pageIndex, pageSize, skip };
  }

  /**
   * [Đoàn Việt Đức] Lấy danh sách tất cả tài khoản người dùng
   */
  async getUsers(query: PaginationDto) {
    const { pageIndex, pageSize, skip } = this.getPagination(query);
    const keyword = query.keyword?.trim();
    const andConditions: any[] = [];

    if (keyword) {
      const normalized = keyword.toLowerCase();
      const orConditions: any[] = [
        { email: { contains: keyword, mode: 'insensitive' } },
        { user: { username: { contains: keyword, mode: 'insensitive' } } },
        { user: { full_name: { contains: keyword, mode: 'insensitive' } } },
      ];

      if (!query.status && (normalized === 'active' || normalized === 'banned')) {
        orConditions.push({ status: normalized });
      }
      if (!query.role && (normalized === 'user' || normalized === 'admin')) {
        orConditions.push({ role: normalized });
      }

      andConditions.push({ OR: orConditions });
    }

    if (query.status) {
      andConditions.push({ status: query.status });
    }

    if (query.role) {
      andConditions.push({ role: query.role });
    }

    const where: any = andConditions.length > 0 ? { AND: andConditions } : {};

    const [total, items] = await Promise.all([
      this.prisma.accounts.count({ where }),
      this.prisma.accounts.findMany({
        where,
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          created_at: true,
          user_id: true,
          user: {
            select: {
              id: true,
              username: true,
              full_name: true,
              avatar_url: true,
              bio: true,
            },
          },
        },
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items,
    };
  }

  /**
   * [Đoàn Việt Đức] Khóa hoặc kích hoạt lại tài khoản người dùng
   */
  async updateUserStatus(
    accountId: number,
    dto: UpdateAdminDto,
    currentAccountId?: number,
  ) {
    if (!dto.status) {
      throw new BadRequestException('Trạng thái không được để trống');
    }

    if (currentAccountId && accountId === currentAccountId && dto.status === 'banned') {
      throw new BadRequestException('Không thể tự khóa tài khoản đang đăng nhập');
    }

    const account = await this.prisma.accounts.findUnique({
      where: { id: accountId },
      select: { id: true },
    });

    if (!account) {
      throw new NotFoundException('Không tìm thấy tài khoản');
    }

    const updated = await this.prisma.accounts.update({
      where: { id: accountId },
      data: { status: dto.status },
      select: {
        id: true,
        email: true,
        status: true,
      },
    });

    return {
      id: updated.id,
      email: updated.email,
      status: updated.status,
      message: `Đã cập nhật trạng thái tài khoản thành ${updated.status}`,
    };
  }

  /**
   * [Đoàn Việt Đức] Quản lý danh sách bài viết toàn hệ thống
   */
  async getPosts(query: PaginationDto) {
    const { pageIndex, pageSize, skip } = this.getPagination(query);
    const keyword = query.keyword?.trim();

    const where: any = {};
    if (keyword) {
      const normalized = keyword.toLowerCase();
      const orConditions: any[] = [
        { caption: { contains: keyword, mode: 'insensitive' } },
        { user: { username: { contains: keyword, mode: 'insensitive' } } },
        { user: { full_name: { contains: keyword, mode: 'insensitive' } } },
        {
          tagged_with: {
            some: {
              hashtag: { tag_name: { contains: keyword, mode: 'insensitive' } },
            },
          },
        },
      ];

      if (normalized === 'active' || normalized === 'banned') {
        orConditions.push({ status: normalized });
      }

      where.OR = orConditions;
    }

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({ where }),
      this.prisma.posts.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              full_name: true,
              avatar_url: true,
            },
          },
          tagged_with: {
            include: {
              hashtag: { select: { id: true, tag_name: true } },
            },
          },
          _count: { select: { likes: true, comments: true } },
        },
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip,
        take: pageSize,
      }),
    ]);

    const items = posts.map((post) => ({
      id: post.id,
      caption: post.caption,
      image_url: post.image_url,
      status: post.status,
      created_at: post.created_at,
      user: post.user,
      hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
      likesCount: post._count.likes,
      commentsCount: post._count.comments,
    }));

    return {
      total,
      pageIndex,
      pageSize,
      items,
    };
  }

  /**
   * [Đoàn Việt Đức] Thống kê tổng quan Dashboard (PostgreSQL Aggregations)
   */
  async getAnalyticsOverview() {
    const [accountGroups, totalPosts, totalComments, totalLikes] =
      await Promise.all([
        this.prisma.accounts.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        this.prisma.posts.count(),
        this.prisma.comments.count(),
        this.prisma.likes.count(),
      ]);

    let totalActiveUsers = 0;
    let totalBannedUsers = 0;

    for (const group of accountGroups) {
      if (group.status === 'active') {
        totalActiveUsers = group._count._all;
      } else if (group.status === 'banned') {
        totalBannedUsers = group._count._all;
      }
    }

    return {
      totalUsers: totalActiveUsers + totalBannedUsers,
      totalActiveUsers,
      totalBannedUsers,
      totalPosts,
      totalComments,
      totalLikes,
    };
  }
}
