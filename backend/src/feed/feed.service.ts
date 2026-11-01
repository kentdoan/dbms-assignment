import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  /**
   * [Nguyễn Trung Nguyên] Bảng tin cá nhân (Home Feed - Multi-table JOIN)
   */
  async getHomeFeed(userId: number, query: PaginationDto) {
    // TODO: [Nguyễn Trung Nguyên] Thực hiện truy vấn JOIN giữa posts, follows, users, likes, comments
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Nguyễn Trung Nguyên] Bảng tin khám phá thịnh hành (Explore Feed - Subquery)
   */
  async getExploreFeed(query: PaginationDto, currentUserId?: number) {
    // TODO: [Nguyễn Trung Nguyên] Thực hiện truy vấn bài viết sắp xếp theo số lượng likes và độ tương tác
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Nguyễn Trung Nguyên] Top Hashtag thịnh hành (PostgreSQL Aggregation GROUP BY & COUNT)
   */
  async getTrendingHashtags(limit: number = 10) {
    // TODO: [Nguyễn Trung Nguyên] Thực hiện GROUP BY trên bảng tagged_with, COUNT(post_id) DESC
    return [];
  }

  /**
   * [Nguyễn Trung Nguyên] Gợi ý bạn bè Friend-of-Friends qua đồ thị Neo4j
   */
  async getSuggestions(userId: number, limit: number = 5) {
    // TODO: [Nguyễn Trung Nguyên] Thực hiện thuật toán duyệt đồ thị 2 bước Friend-of-Friends trên Neo4j
    return [];
  }
}
