import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  /**
   * [Nguyễn Tuấn Anh] Lấy hồ sơ công khai của người dùng
   */
  async getProfile(targetUserId: number, currentUserId?: number) {
    // TODO: [Nguyễn Tuấn Anh] Lấy thông tin user từ PostgreSQL, đếm posts, followers, following
    return null;
  }

  /**
   * [Nguyễn Tuấn Anh] Cập nhật thông tin hồ sơ của bản thân
   */
  async updateProfile(userId: number, dto: UpdateUserDto) {
    // TODO: [Nguyễn Tuấn Anh] Thực hiện UPDATE vào bảng users trong PostgreSQL
    return null;
  }

  /**
   * [Nguyễn Tuấn Anh] Lấy danh sách người theo dõi (Followers)
   */
  async getFollowers(userId: number, query: PaginationDto) {
    // TODO: [Nguyễn Tuấn Anh] Truy vấn bảng follows (WHERE followee_id = userId) có phân trang
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Nguyễn Tuấn Anh] Lấy danh sách đang theo dõi (Following)
   */
  async getFollowing(userId: number, query: PaginationDto) {
    // TODO: [Nguyễn Tuấn Anh] Truy vấn bảng follows (WHERE follower_id = userId) có phân trang
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Đoàn Việt Đức] Gợi ý bạn bè Friend-of-Friends qua đồ thị Neo4j
   */
  async getSuggestions(userId: number, limit: number = 5) {
    // TODO: [Đoàn Việt Đức] Thực hiện Cypher query trên Neo4j tìm bạn chung 2 bước (Friend-of-Friends)
    return [];
  }

  /**
   * [Đoàn Việt Đức] Theo dõi người dùng khác
   */
  async followUser(followerId: number, followeeId: number) {
    // TODO: [Đoàn Việt Đức] Chèn bản ghi vào bảng follows (PostgreSQL) và MERGE quan hệ [:FOLLOWS] trên Neo4j
    return { success: true };
  }

  /**
   * [Đoàn Việt Đức] Hủy theo dõi người dùng
   */
  async unfollowUser(followerId: number, followeeId: number) {
    // TODO: [Đoàn Việt Đức] Xóa bản ghi trong bảng follows (PostgreSQL) và DELETE quan hệ [:FOLLOWS] trên Neo4j
    return { success: true };
  }
}
