import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { UpdateAdminDto } from './dto/update-admin.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * [Nguyễn Tuấn Anh] Lấy danh sách tất cả tài khoản người dùng
   */
  async getUsers(query: PaginationDto) {
    // TODO: [Nguyễn Tuấn Anh] Truy vấn bảng accounts JOIN users có phân trang và lọc theo email/username
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Nguyễn Tuấn Anh] Khóa hoặc kích hoạt lại tài khoản người dùng
   */
  async updateUserStatus(accountId: number, dto: UpdateAdminDto) {
    // TODO: [Nguyễn Tuấn Anh] Thực hiện UPDATE status trên bảng accounts
    return null;
  }

  /**
   * [Nguyễn Tuấn Anh] Quản lý danh sách bài viết toàn hệ thống
   */
  async getPosts(query: PaginationDto) {
    // TODO: [Nguyễn Tuấn Anh] Truy vấn bảng posts toàn hệ thống (bao gồm bài viết active và banned)
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Nguyễn Tuấn Anh] Thống kê tổng quan Dashboard (PostgreSQL Aggregations)
   */
  async getAnalyticsOverview() {
    // TODO: [Nguyễn Tuấn Anh] Sử dụng các hàm tổng hợp COUNT(*) từ accounts, posts, comments, likes
    return {
      totalUsers: 0,
      totalActiveUsers: 0,
      totalBannedUsers: 0,
      totalPosts: 0,
      totalComments: 0,
      totalLikes: 0,
    };
  }
}
