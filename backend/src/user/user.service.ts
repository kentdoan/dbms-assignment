import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import neo4j from 'neo4j-driver';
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
    const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 5;

    const toNativeNumber = (val: any): number => {
      if (val === null || val === undefined) return 0;
      if (typeof val === 'number') return val;
      if (typeof val === 'bigint') return Number(val);
      if (neo4j.isInt(val)) return val.toNumber();
      if (typeof val?.toNumber === 'function') return val.toNumber();
      return Number(val);
    };

    const records = await this.neo4j.read<{
      suggestedUserId: any;
      username: string | null;
      mutualCount: any;
    }>(
      `MATCH (u:User {userId: $userId})-[:FOLLOWS]->(friend:User)-[:FOLLOWS]->(fof:User)
       WHERE fof.userId <> $userId AND NOT (u)-[:FOLLOWS]->(fof)
       RETURN fof.userId AS suggestedUserId,
              fof.username AS username,
              COUNT(DISTINCT friend) AS mutualCount
       ORDER BY mutualCount DESC, suggestedUserId ASC
       LIMIT $limit`,
      {
        userId: neo4j.int(userId),
        limit: neo4j.int(safeLimit),
      },
    );

    if (records.length === 0) {
      return [];
    }

    const suggestions = records.map((record) => ({
      userId: toNativeNumber(record.suggestedUserId),
      username: record.username,
      mutualFollowersCount: toNativeNumber(record.mutualCount),
    }));

    const userIds = suggestions.map((item) => item.userId);
    const users = await this.prisma.users.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        username: true,
        full_name: true,
        avatar_url: true,
      },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    return suggestions.map((item) => {
      const profile = userMap.get(item.userId);
      return {
        userId: item.userId,
        username: profile?.username ?? item.username ?? '',
        full_name: profile?.full_name ?? null,
        avatar_url: profile?.avatar_url ?? null,
        mutualFollowersCount: item.mutualFollowersCount,
      };
    });
  }

  /**
   * [Đoàn Việt Đức] Theo dõi người dùng khác
   */
  async followUser(followerId: number, followeeId: number) {
    if (followerId === followeeId) {
      throw new BadRequestException('Không thể tự theo dõi chính mình');
    }

    const targetUser = await this.prisma.users.findUnique({
      where: { id: followeeId },
    });
    if (!targetUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const existingFollow = await this.prisma.follows.findUnique({
      where: {
        follower_id_followee_id: {
          follower_id: followerId,
          followee_id: followeeId,
        },
      },
    });
    if (existingFollow) {
      throw new ConflictException('Đã theo dõi người dùng này trước đó');
    }

    await this.prisma.follows.create({
      data: {
        follower_id: followerId,
        followee_id: followeeId,
      },
    });

    try {
      await this.neo4j.write(
        `MERGE (a:User {userId: $followerId})
         MERGE (b:User {userId: $followeeId})
         MERGE (a)-[:FOLLOWS]->(b)`,
        {
          followerId: neo4j.int(followerId),
          followeeId: neo4j.int(followeeId),
        },
      );
    } catch (error) {
      await this.prisma.follows.delete({
        where: {
          follower_id_followee_id: {
            follower_id: followerId,
            followee_id: followeeId,
          },
        },
      });
      throw error;
    }

    return {
      success: true,
      message: 'Đã theo dõi người dùng thành công',
    };
  }

  /**
   * [Đoàn Việt Đức] Hủy theo dõi người dùng
   */
  async unfollowUser(followerId: number, followeeId: number) {
    const existingFollow = await this.prisma.follows.findUnique({
      where: {
        follower_id_followee_id: {
          follower_id: followerId,
          followee_id: followeeId,
        },
      },
    });

    if (!existingFollow) {
      throw new NotFoundException('Chưa từng theo dõi người dùng này');
    }

    await this.prisma.follows.delete({
      where: {
        follower_id_followee_id: {
          follower_id: followerId,
          followee_id: followeeId,
        },
      },
    });

    try {
      await this.neo4j.write(
        `MATCH (a:User {userId: $followerId})-[r:FOLLOWS]->(b:User {userId: $followeeId})
         DELETE r`,
        {
          followerId: neo4j.int(followerId),
          followeeId: neo4j.int(followeeId),
        },
      );
    } catch (error) {
      await this.prisma.follows.create({
        data: {
          follower_id: followerId,
          followee_id: followeeId,
        },
      });
      throw error;
    }

    return {
      success: true,
      message: 'Đã hủy theo dõi người dùng thành công',
    };
  }
}
