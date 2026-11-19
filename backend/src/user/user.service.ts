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
   * [Đoàn Việt Đức] Lấy hồ sơ công khai của người dùng
   */
  async getProfile(targetUserId: number, currentUserId?: number) {
    const user = await this.prisma.users.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        username: true,
        full_name: true,
        avatar_url: true,
        bio: true,
        _count: {
          select: {
            posts: { where: { status: 'active' } },
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    let isFollowing = false;
    if (currentUserId && currentUserId !== targetUserId) {
      const existingFollow = await this.prisma.follows.findUnique({
        where: {
          follower_id_followee_id: {
            follower_id: currentUserId,
            followee_id: targetUserId,
          },
        },
        select: { follower_id: true },
      });
      isFollowing = Boolean(existingFollow);
    }

    return {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      avatar_url: user.avatar_url,
      bio: user.bio,
      postsCount: user._count.posts,
      followersCount: user._count.followers,
      followingCount: user._count.following,
      isFollowing,
    };
  }

  /**
   * [Đoàn Việt Đức] Cập nhật thông tin hồ sơ của bản thân
   */
  async updateProfile(userId: number, dto: UpdateUserDto) {
    const existingUser = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        full_name: true,
        avatar_url: true,
        bio: true,
      },
    });

    if (!existingUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const updateData: {
      full_name?: string;
      avatar_url?: string;
      bio?: string;
    } = {};

    if (dto.full_name !== undefined) {
      updateData.full_name = dto.full_name;
    }
    if (dto.avatar_url !== undefined) {
      updateData.avatar_url = dto.avatar_url;
    }
    if (dto.bio !== undefined) {
      updateData.bio = dto.bio;
    }

    if (Object.keys(updateData).length === 0) {
      return existingUser;
    }

    return this.prisma.users.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        full_name: true,
        avatar_url: true,
        bio: true,
      },
    });
  }

  /**
   * [Đoàn Việt Đức] Lấy danh sách người theo dõi (Followers)
   */
  async getFollowers(userId: number, query: PaginationDto) {
    const { pageIndex, pageSize, skip } = this.getPagination(query);

    const targetUser = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const keyword = query.keyword?.trim();
    const where: any = { followee_id: userId };
    if (keyword) {
      where.follower = {
        OR: [
          { username: { contains: keyword, mode: 'insensitive' } },
          { full_name: { contains: keyword, mode: 'insensitive' } },
        ],
      };
    }

    const [total, rows] = await Promise.all([
      this.prisma.follows.count({ where }),
      this.prisma.follows.findMany({
        where,
        select: {
          follower: {
            select: {
              id: true,
              username: true,
              full_name: true,
              avatar_url: true,
            },
          },
        },
        orderBy: { follower_id: 'asc' },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: rows.map((row) => row.follower),
    };
  }

  /**
   * [Đoàn Việt Đức] Lấy danh sách đang theo dõi (Following)
   */
  async getFollowing(userId: number, query: PaginationDto) {
    const { pageIndex, pageSize, skip } = this.getPagination(query);

    const targetUser = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!targetUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const keyword = query.keyword?.trim();
    const where: any = { follower_id: userId };
    if (keyword) {
      where.followee = {
        OR: [
          { username: { contains: keyword, mode: 'insensitive' } },
          { full_name: { contains: keyword, mode: 'insensitive' } },
        ],
      };
    }

    const [total, rows] = await Promise.all([
      this.prisma.follows.count({ where }),
      this.prisma.follows.findMany({
        where,
        select: {
          followee: {
            select: {
              id: true,
              username: true,
              full_name: true,
              avatar_url: true,
            },
          },
        },
        orderBy: { followee_id: 'asc' },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: rows.map((row) => row.followee),
    };
  }

  /**
   * [Đoàn Việt Đức] Gợi ý bạn bè Friend-of-Friends qua đồ thị Neo4j
   */
  async getSuggestions(userId: number, limit: number = 5) {
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new BadRequestException('Giới hạn gợi ý phải là số nguyên dương');
    }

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
        limit: neo4j.int(limit),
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

    return suggestions.flatMap((item) => {
      const profile = userMap.get(item.userId);
      if (!profile) {
        return [];
      }
      return [
        {
          userId: item.userId,
          username: profile.username || item.username || '',
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
          mutualFollowersCount: item.mutualFollowersCount,
        },
      ];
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
