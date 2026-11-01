import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class InteractionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  /**
   * [Nguyễn Trung Nguyên] Thả tim bài viết
   */
  async likePost(userId: number, postId: number) {
    // TODO: [Nguyễn Trung Nguyên] Chèn vào bảng likes (PostgreSQL) và MERGE quan hệ [:LIKES] trên Neo4j
    return { success: true };
  }

  /**
   * [Nguyễn Trung Nguyên] Bỏ thả tim bài viết
   */
  async unlikePost(userId: number, postId: number) {
    // TODO: [Nguyễn Trung Nguyên] Xóa khỏi bảng likes (PostgreSQL) và DELETE quan hệ [:LIKES] trên Neo4j
    return { success: true };
  }

  /**
   * [Nguyễn Trung Nguyên] Lấy danh sách người đã thả tim bài viết
   */
  async getLikes(postId: number, query: PaginationDto) {
    // TODO: [Nguyễn Trung Nguyên] Truy vấn bảng likes JOIN users (WHERE post_id = postId) có phân trang
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }
}
