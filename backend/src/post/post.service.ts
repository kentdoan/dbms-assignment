import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';

@Injectable()
export class PostService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
  ) {}

  async createPost(userId: number, dto: CreatePostDto) {
    // 1. Transaction in PostgreSQL
    const createdPost = await this.prisma.$transaction(async (tx) => {
      const post = await tx.posts.create({
        data: {
          caption: dto.caption,
          image_url: dto.image_url || null,
          status: 'active',
          user_id: userId,
        },
      });

      // Handle hashtags
      if (dto.hashtags && dto.hashtags.length > 0) {
        for (const rawTag of dto.hashtags) {
          const tagName = rawTag.trim().toLowerCase().replace(/^#/, '');
          if (!tagName) continue;

          // Upsert hashtag
          const hashtag = await tx.hashtags.upsert({
            where: { tag_name: tagName },
            update: {},
            create: { tag_name: tagName },
          });

          // Link to tagged_with
          await tx.tagged_with.create({
            data: {
              post_id: post.id,
              hashtag_id: hashtag.id,
            },
          });
        }
      }

      return post;
    });

    // 2. Neo4j Graph Synchronization: (:User)-[:POSTED]->(:Post)-[:TAGGED_WITH]->(:Hashtag)
    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         CREATE (p:Post {postId: $postId, createdAt: datetime()})
         MERGE (u)-[:POSTED]->(p)`,
        { userId, postId: createdPost.id },
      );

      if (dto.hashtags && dto.hashtags.length > 0) {
        for (const rawTag of dto.hashtags) {
          const tagName = rawTag.trim().toLowerCase().replace(/^#/, '');
          if (!tagName) continue;
          await this.neo4j.write(
            `MATCH (p:Post {postId: $postId})
             MERGE (h:Hashtag {name: $tagName})
             MERGE (p)-[:TAGGED_WITH]->(h)`,
            { postId: createdPost.id, tagName },
          );
        }
      }
    } catch {
      // Non-blocking sync fallback
    }

    return this.getPostById(createdPost.id, userId);
  }

  async getPosts(query: PaginationDto, currentUserId?: number) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const where: any = { status: 'active' };
    if (query.keyword) {
      where.caption = { contains: query.keyword, mode: 'insensitive' };
    }

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({ where }),
      this.prisma.posts.findMany({
        where,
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

    // Check likes for current user if logged in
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

    const items = posts.map((post) => ({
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
    }));

    return {
      total,
      pageIndex,
      pageSize,
      items,
    };
  }

  async getPostById(postId: number, currentUserId?: number) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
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
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    let isLiked = false;
    if (currentUserId) {
      const like = await this.prisma.likes.findUnique({
        where: {
          user_id_post_id: {
            user_id: currentUserId,
            post_id: postId,
          },
        },
      });
      isLiked = !!like;
    }

    return {
      id: post.id,
      caption: post.caption,
      image_url: post.image_url,
      status: post.status,
      created_at: post.created_at,
      user: post.user,
      likesCount: post._count.likes,
      commentsCount: post._count.comments,
      hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
      isLiked,
    };
  }

  async updatePost(postId: number, userId: number, dto: UpdatePostDto) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    if (post.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa bài viết này');
    }

    const updated = await this.prisma.posts.update({
      where: { id: postId },
      data: {
        ...(dto.caption !== undefined && { caption: dto.caption }),
        ...(dto.image_url !== undefined && { image_url: dto.image_url }),
      },
    });

    return updated;
  }

  async deletePost(postId: number, userId: number, userRole: string) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    if (post.user_id !== userId && userRole !== 'admin') {
      throw new ForbiddenException('Bạn không có quyền xóa bài viết này');
    }

    // 1. PostgreSQL delete (cascade removes comments, likes, tagged_with)
    await this.prisma.posts.delete({
      where: { id: postId },
    });

    // 2. Neo4j delete node and edges
    try {
      await this.neo4j.write(
        `MATCH (p:Post {postId: $postId})
         DETACH DELETE p`,
        { postId },
      );
    } catch {
      // Non-blocking fallback
    }

    return { success: true, message: 'Đã xóa bài viết thành công' };
  }

  async getComments(postId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const [total, comments] = await Promise.all([
      this.prisma.comments.count({ where: { post_id: postId } }),
      this.prisma.comments.findMany({
        where: { post_id: postId },
        include: {
          user: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
        },
        orderBy: { created_at: 'asc' },
        skip,
        take: pageSize,
      }),
    ]);

    return {
      total,
      pageIndex,
      pageSize,
      items: comments,
    };
  }

  async addComment(postId: number, userId: number, dto: CreateCommentDto) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    const comment = await this.prisma.comments.create({
      data: {
        content: dto.content,
        post_id: postId,
        user_id: userId,
      },
      include: {
        user: {
          select: { id: true, username: true, full_name: true, avatar_url: true },
        },
      },
    });

    return comment;
  }

  async getUserPosts(targetUserId: number, query: PaginationDto, currentUserId?: number) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    const where: any = { user_id: targetUserId, status: 'active' };

    const [total, posts] = await Promise.all([
      this.prisma.posts.count({ where }),
      this.prisma.posts.findMany({
        where,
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

    const items = posts.map((post) => ({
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
    }));

    return {
      total,
      pageIndex,
      pageSize,
      items,
    };
  }
}
