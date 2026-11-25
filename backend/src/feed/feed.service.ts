import { BadRequestException, Injectable } from '@nestjs/common';
import neo4j from 'neo4j-driver';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

type FeedRow = {
  id: number;
  caption: string | null;
  image_url: string | null;
  created_at: Date | null;
  author_id: number;
  author_username: string;
  author_full_name: string | null;
  author_avatar_url: string | null;
  likes_count: number;
  comments_count: number;
  is_liked: boolean;
};

function getPagination(query: PaginationDto) {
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

function toNativeNumber(value: unknown): number {
  if (neo4j.isInt(value)) {
    return value.toNumber();
  }
  if (typeof value === 'number') {
    return value;
  }
  throw new TypeError('Neo4j returned a non-numeric value');
}

function mapFeedRow(row: FeedRow) {
  return {
    id: row.id,
    caption: row.caption,
    image_url: row.image_url,
    created_at: row.created_at,
    user: {
      id: row.author_id,
      username: row.author_username,
      full_name: row.author_full_name,
      avatar_url: row.author_avatar_url,
    },
    likes_count: row.likes_count,
    comments_count: row.comments_count,
    is_liked: row.is_liked,
  };
}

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
    const { pageIndex, pageSize, skip } = getPagination(query);
    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<FeedRow[]>`
        SELECT
          p.id,
          p.caption,
          p.image_url,
          p.created_at,
          u.id AS author_id,
          u.username AS author_username,
          u.full_name AS author_full_name,
          u.avatar_url AS author_avatar_url,
          (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = p.id) AS likes_count,
          (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comments_count,
          EXISTS (
            SELECT 1 FROM likes my_like
            WHERE my_like.post_id = p.id AND my_like.user_id = ${userId}
          ) AS is_liked
        FROM posts p
        JOIN users u ON u.id = p.user_id
        WHERE (
            p.user_id = ${userId}
            OR EXISTS (
              SELECT 1 FROM follows f
              WHERE f.follower_id = ${userId}
                AND f.followee_id = p.user_id
            )
          )
          AND p.status = 'active'
        ORDER BY p.created_at DESC NULLS LAST, p.id DESC
        LIMIT ${pageSize}
        OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: number }>>`
        SELECT COUNT(*)::int AS total
        FROM posts p
        WHERE (
            p.user_id = ${userId}
            OR EXISTS (
              SELECT 1 FROM follows f
              WHERE f.follower_id = ${userId}
                AND f.followee_id = p.user_id
            )
          )
          AND p.status = 'active'
      `,
    ]);

    return {
      items: rows.map(mapFeedRow),
      total: countRows[0]?.total ?? 0,
      pageIndex,
      pageSize,
    };
  }

  /**
   * [Nguyễn Trung Nguyên] Bảng tin khám phá thịnh hành (Explore Feed - Subquery)
   */
  async getExploreFeed(query: PaginationDto, currentUserId?: number) {
    const { pageIndex, pageSize, skip } = getPagination(query);
    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<FeedRow[]>`
        SELECT
          p.id,
          p.caption,
          p.image_url,
          p.created_at,
          u.id AS author_id,
          u.username AS author_username,
          u.full_name AS author_full_name,
          u.avatar_url AS author_avatar_url,
          engagement.likes_count,
          engagement.comments_count,
          EXISTS (
            SELECT 1 FROM likes my_like
            WHERE my_like.post_id = p.id
              AND my_like.user_id = ${currentUserId ?? 0}
          ) AS is_liked
        FROM posts p
        JOIN users u ON u.id = p.user_id
        CROSS JOIN LATERAL (
          SELECT
            (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = p.id) AS likes_count,
            (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comments_count
        ) engagement
        WHERE p.status = 'active'
          AND (engagement.likes_count + engagement.comments_count) >= (
            SELECT COALESCE(AVG(
              (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = sub_p.id) +
              (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = sub_p.id)
            ), 0)
            FROM posts sub_p
            WHERE sub_p.status = 'active'
          )
        ORDER BY
          engagement.likes_count + engagement.comments_count DESC,
          p.created_at DESC NULLS LAST,
          p.id DESC
        LIMIT ${pageSize}
        OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: number }>>`
        SELECT COUNT(*)::int AS total
        FROM posts p
        CROSS JOIN LATERAL (
          SELECT
            (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = p.id) AS likes_count,
            (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comments_count
        ) engagement
        WHERE p.status = 'active'
          AND (engagement.likes_count + engagement.comments_count) >= (
            SELECT COALESCE(AVG(
              (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = sub_p.id) +
              (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = sub_p.id)
            ), 0)
            FROM posts sub_p
            WHERE sub_p.status = 'active'
          )
      `,
    ]);

    return {
      items: rows.map(mapFeedRow),
      total: countRows[0]?.total ?? 0,
      pageIndex,
      pageSize,
    };
  }

  /**
   * [Nguyễn Trung Nguyên] Top Hashtag thịnh hành (PostgreSQL Aggregation GROUP BY & COUNT)
   */
  async getTrendingHashtags(limit: number = 10) {
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new BadRequestException('Giới hạn hashtag phải là số nguyên dương');
    }

    return this.prisma.$queryRaw<
      Array<{ id: number; tag_name: string; post_count: number }>
    >`
      SELECT
        h.id,
        h.tag_name,
        COUNT(tw.post_id)::int AS post_count
      FROM hashtags h
      JOIN tagged_with tw ON tw.hashtag_id = h.id
      JOIN posts p ON p.id = tw.post_id
      WHERE p.status = 'active'
      GROUP BY h.id, h.tag_name
      ORDER BY post_count DESC, h.tag_name ASC
      LIMIT ${limit}
    `;
  }

  /**
   * [Nguyễn Trung Nguyên] Gợi ý bạn bè Friend-of-Friends qua đồ thị Neo4j
   */
  async getSuggestions(userId: number, limit: number = 5) {
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new BadRequestException('Giới hạn gợi ý phải là số nguyên dương');
    }

    const records = await this.neo4j.read<{
      suggestedUserId: unknown;
      username: string | null;
      mutualCount: unknown;
    }>(
      `MATCH (me:User {userId: $userId})-[:FOLLOWS]->(friend:User)-[:FOLLOWS]->(suggestion:User)
       WHERE suggestion.userId <> $userId
         AND NOT (me)-[:FOLLOWS]->(suggestion)
       RETURN suggestion.userId AS suggestedUserId,
              suggestion.username AS username,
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
    const users = await this.prisma.users.findMany({
      where: { id: { in: suggestions.map((suggestion) => suggestion.userId) } },
      select: {
        id: true,
        username: true,
        full_name: true,
        avatar_url: true,
      },
    });
    const userMap = new Map(users.map((user) => [user.id, user]));

    return suggestions.flatMap((suggestion) => {
      const user = userMap.get(suggestion.userId);
      if (!user) {
        return [];
      }

      return [{
        userId: user.id,
        username: user.username || suggestion.username || '',
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        mutualFollowersCount: suggestion.mutualFollowersCount,
      }];
    });
  }
}
