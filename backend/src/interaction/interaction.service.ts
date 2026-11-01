import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class InteractionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  async likePost(userId: number, postId: number) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // 1. PostgreSQL insert
    try {
      await this.prisma.likes.create({
        data: {
          user_id: userId,
          post_id: postId,
        },
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Bạn đã thích bài viết này rồi');
      }
      throw error;
    }

    // 2. Neo4j Graph write: (:User)-[:LIKES]->(:Post)
    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         MERGE (p:Post {postId: $postId})
         MERGE (u)-[:LIKES]->(p)`,
        { userId, postId },
      );
    } catch {
      // Non-blocking sync fallback
    }

    return { success: true, message: 'Đã thích bài viết thành công' };
  }

  async unlikePost(userId: number, postId: number) {
    // 1. PostgreSQL delete
    try {
      await this.prisma.likes.delete({
        where: {
          user_id_post_id: {
            user_id: userId,
            post_id: postId,
          },
        },
      });
    } catch {
      throw new NotFoundException('Bạn chưa thích bài viết này');
    }

    // 2. Neo4j Graph delete
    try {
      await this.neo4j.write(
        `MATCH (u:User {userId: $userId})-[r:LIKES]->(p:Post {postId: $postId})
         DELETE r`,
        { userId, postId },
      );
    } catch {
      // Non-blocking sync fallback
    }

    return { success: true, message: 'Đã bỏ thích bài viết thành công' };
  }

  async getLikes(postId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const [total, likes] = await Promise.all([
      this.prisma.likes.count({ where: { post_id: postId } }),
      this.prisma.likes.findMany({
        where: { post_id: postId },
        include: {
          user: {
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
      items: likes.map((l) => l.user),
    };
  }

  async deleteComment(commentId: number, userId: number, userRole: string) {
    const comment = await this.prisma.comments.findUnique({
      where: { id: commentId },
      include: { post: true },
    });

    if (!comment) {
      throw new NotFoundException('Không tìm thấy bình luận');
    }

    // Allowed if author of comment, author of post, or admin
    const isCommentAuthor = comment.user_id === userId;
    const isPostAuthor = comment.post.user_id === userId;
    const isAdmin = userRole === 'admin';

    if (!isCommentAuthor && !isPostAuthor && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này');
    }

    await this.prisma.comments.delete({
      where: { id: commentId },
    });

    return { success: true, message: 'Đã xóa bình luận thành công' };
  }
}
