import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  async getProfile(targetUserId: number, currentUserId?: number) {
    const user = await this.prisma.users.findUnique({
      where: { id: targetUserId },
      include: {
        _count: {
          select: {
            posts: true,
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
      const followRecord = await this.prisma.follows.findUnique({
        where: {
          follower_id_followee_id: {
            follower_id: currentUserId,
            followee_id: targetUserId,
          },
        },
      });
      isFollowing = !!followRecord;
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

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const updated = await this.prisma.users.update({
      where: { id: userId },
      data: {
        ...(dto.full_name !== undefined && { full_name: dto.full_name }),
        ...(dto.avatar_url !== undefined && { avatar_url: dto.avatar_url }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
      },
    });

    return updated;
  }

  async followUser(followerId: number, followeeId: number) {
    if (followerId === followeeId) {
      throw new BadRequestException('Bạn không thể tự theo dõi chính mình');
    }

    const targetUser = await this.prisma.users.findUnique({
      where: { id: followeeId },
    });
    if (!targetUser) {
      throw new NotFoundException('Người dùng cần theo dõi không tồn tại');
    }

    // 1. PostgreSQL transaction / write
    try {
      await this.prisma.follows.create({
        data: {
          follower_id: followerId,
          followee_id: followeeId,
        },
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Bạn đã theo dõi người dùng này rồi');
      }
      throw error;
    }

    // 2. Neo4j Graph write: (:User)-[:FOLLOWS]->(:User)
    try {
      await this.neo4j.write(
        `MERGE (follower:User {userId: $followerId})
         MERGE (followee:User {userId: $followeeId})
         MERGE (follower)-[:FOLLOWS]->(followee)`,
        { followerId, followeeId },
      );
    } catch {
      // Non-blocking sync fallback
    }

    return { success: true, message: 'Đã theo dõi người dùng thành công' };
  }

  async unfollowUser(followerId: number, followeeId: number) {
    if (followerId === followeeId) {
      throw new BadRequestException('Không hợp lệ');
    }

    // 1. PostgreSQL delete
    try {
      await this.prisma.follows.delete({
        where: {
          follower_id_followee_id: {
            follower_id: followerId,
            followee_id: followeeId,
          },
        },
      });
    } catch {
      throw new NotFoundException('Bạn chưa theo dõi người dùng này');
    }

    // 2. Neo4j Graph delete relationship
    try {
      await this.neo4j.write(
        `MATCH (a:User {userId: $followerId})-[r:FOLLOWS]->(b:User {userId: $followeeId})
         DELETE r`,
        { followerId, followeeId },
      );
    } catch {
      // Non-blocking sync fallback
    }

    return { success: true, message: 'Đã hủy theo dõi người dùng thành công' };
  }

  async getFollowers(userId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const [total, followers] = await Promise.all([
      this.prisma.follows.count({ where: { followee_id: userId } }),
      this.prisma.follows.findMany({
        where: { followee_id: userId },
        include: {
          follower: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
        },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: followers.map((f) => f.follower),
    };
  }

  async getFollowing(userId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const [total, following] = await Promise.all([
      this.prisma.follows.count({ where: { follower_id: userId } }),
      this.prisma.follows.findMany({
        where: { follower_id: userId },
        include: {
          followee: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
        },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: following.map((f) => f.followee),
    };
  }

  async getSuggestions(userId: number, limit: number = 5) {
    try {
      const cypher = `
        MATCH (u:User {userId: $userId})-[:FOLLOWS]->(friend:User)-[:FOLLOWS]->(fof:User)
        WHERE fof.userId <> $userId AND NOT (u)-[:FOLLOWS]->(fof)
        RETURN fof.userId AS suggestedUserId, fof.username AS username, COUNT(friend) AS mutualCount
        ORDER BY mutualCount DESC
        LIMIT $limit
      `;
      const records = await this.neo4j.read<{
        suggestedUserId: any;
        username: string;
        mutualCount: any;
      }>(cypher, { userId, limit });

      if (records.length > 0) {
        const userIds = records.map((r) => Number(r.suggestedUserId));
        const users = await this.prisma.users.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true, full_name: true, avatar_url: true },
        });

        const usersMap = new Map(users.map((u) => [u.id, u]));

        return records.map((r) => {
          const u = usersMap.get(Number(r.suggestedUserId));
          return {
            userId: Number(r.suggestedUserId),
            username: u?.username || r.username,
            full_name: u?.full_name || null,
            avatar_url: u?.avatar_url || null,
            mutualFollowersCount: Number(r.mutualCount),
          };
        });
      }
    } catch {
      // Fallback if graph query fails
    }

    const followings = await this.prisma.follows.findMany({
      where: { follower_id: userId },
      select: { followee_id: true },
    });
    const excludeIds = [userId, ...followings.map((f) => f.followee_id)];

    const popularUsers = await this.prisma.users.findMany({
      where: { id: { notIn: excludeIds } },
      include: {
        _count: {
          select: { followers: true },
        },
      },
      orderBy: {
        followers: { _count: 'desc' },
      },
      take: limit,
    });

    return popularUsers.map((u) => ({
      userId: u.id,
      username: u.username,
      full_name: u.full_name,
      avatar_url: u.avatar_url,
      mutualFollowersCount: 0,
    }));
  }
}
