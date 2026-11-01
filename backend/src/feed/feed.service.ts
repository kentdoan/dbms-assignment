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
   * Home Timeline: Bài viết từ những người đang theo dõi
   */
  async getHomeFeed(userId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    // Lấy danh sách ID người đang follow
    const followings = await this.prisma.follows.findMany({
      where: { follower_id: userId },
      select: { followee_id: true },
    });
    const followeeIds = followings.map((f) => f.followee_id);
    followeeIds.push(userId); // Bao gồm cả bài viết của chính mình

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({
        where: { user_id: { in: followeeIds }, status: 'active' },
      }),
      this.prisma.posts.findMany({
        where: { user_id: { in: followeeIds }, status: 'active' },
        include: {
          user: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
          tagged_with: {
            include: { hashtag: true },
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

    // Check likes
    const userLikes = await this.prisma.likes.findMany({
      where: {
        user_id: userId,
        post_id: { in: posts.map((p) => p.id) },
      },
      select: { post_id: true },
    });
    const likedPostIds = new Set(userLikes.map((l) => l.post_id));

    return {
      total,
      pageIndex,
      pageSize,
      items: posts.map((post) => ({
        id: post.id,
        caption: post.caption,
        image_url: post.image_url,
        status: post.status,
        created_at: post.created_at,
        user: post.user,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
        isLiked: likedPostIds.has(post.id),
      })),
    };
  }

  /**
   * Explore Feed: Bài viết nổi bật xếp theo tương tác
   */
  async getExploreFeed(query: PaginationDto, currentUserId?: number) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({ where: { status: 'active' } }),
      this.prisma.posts.findMany({
        where: { status: 'active' },
        include: {
          user: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
          tagged_with: {
            include: { hashtag: true },
          },
          _count: {
            select: { likes: true, comments: true },
          },
        },
        orderBy: [
          { likes: { _count: 'desc' } },
          { created_at: 'desc' },
        ],
        skip,
        take: pageSize,
      }),
    ]);

    let likedPostIds = new Set<number>();
    if (currentUserId && posts.length > 0) {
      const userLikes = await this.prisma.likes.findMany({
        where: {
          user_id: currentUserId,
          post_id: { in: posts.map((p) => p.id) },
        },
        select: { post_id: true },
      });
      likedPostIds = new Set(userLikes.map((l) => l.post_id));
    }

    return {
      total,
      pageIndex,
      pageSize,
      items: posts.map((post) => ({
        id: post.id,
        caption: post.caption,
        image_url: post.image_url,
        status: post.status,
        created_at: post.created_at,
        user: post.user,
        likesCount: post._count.likes,
        commentsCount: post._count.comments,
        hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
        isLiked: likedPostIds.has(post.id),
      })),
    };
  }

  /**
   * Trending Hashtags (SQL Aggregation GROUP BY / COUNT)
   */
  async getTrendingHashtags(limit: number = 10) {
    const hashtags = await this.prisma.hashtags.findMany({
      include: {
        _count: {
          select: { tagged_with: true },
        },
      },
      orderBy: {
        tagged_with: {
          _count: 'desc',
        },
      },
      take: limit,
    });

    return hashtags.map((h) => ({
      id: h.id,
      tag_name: h.tag_name,
      postsCount: h._count.tagged_with,
    }));
  }

  /**
   * Friend of Friends Recommendation (Neo4j Graph Cypher Query)
   */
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
      // Fallback to active users in PostgreSQL if graph has not enough data
    }

    // Fallback: Lấy người dùng có nhiều followers nhất chưa theo dõi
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
