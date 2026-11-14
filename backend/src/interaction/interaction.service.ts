import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import neo4j from 'neo4j-driver';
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
    const post = await this.prisma.posts.findFirst({
      where: { id: postId, status: 'active' },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    try {
      await this.prisma.likes.create({
        data: { user_id: userId, post_id: postId },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Đã thích bài viết trước đó');
      }
      throw error;
    }

    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         MERGE (p:Post {postId: $postId})
         MERGE (u)-[:LIKES]->(p)`,
        {
          userId: neo4j.int(userId),
          postId: neo4j.int(postId),
        },
      );
    } catch (error) {
      await this.prisma.likes.delete({
        where: {
          user_id_post_id: { user_id: userId, post_id: postId },
        },
      });
      throw error;
    }

    return { success: true };
  }

  /**
   * [Nguyễn Trung Nguyên] Bỏ thả tim bài viết
   */
  async unlikePost(userId: number, postId: number) {
    const existingLike = await this.prisma.likes.findUnique({
      where: {
        user_id_post_id: { user_id: userId, post_id: postId },
      },
    });
    if (!existingLike) {
      throw new NotFoundException('Chưa thích bài viết này');
    }

    await this.prisma.likes.delete({
      where: {
        user_id_post_id: { user_id: userId, post_id: postId },
      },
    });

    try {
      await this.neo4j.write(
        `MATCH (u:User {userId: $userId})-[r:LIKES]->(p:Post {postId: $postId})
         DELETE r`,
        {
          userId: neo4j.int(userId),
          postId: neo4j.int(postId),
        },
      );
    } catch (error) {
      await this.prisma.likes.create({
        data: { user_id: userId, post_id: postId },
      });
      throw error;
    }

    return { success: true };
  }

  /**
   * [Nguyễn Trung Nguyên] Lấy danh sách người đã thả tim bài viết
   */
  async getLikes(postId: number, query: PaginationDto) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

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

    const [likes, total] = await Promise.all([
      this.prisma.likes.findMany({
        where: { post_id: postId },
        select: {
          user: {
            select: {
              id: true,
              username: true,
              full_name: true,
              avatar_url: true,
            },
          },
        },
        orderBy: { user_id: 'asc' },
        skip,
        take: pageSize,
      }),
      this.prisma.likes.count({ where: { post_id: postId } }),
    ]);

    return {
      items: likes.map((like) => like.user),
      total,
      pageIndex,
      pageSize,
    };
  }
}
