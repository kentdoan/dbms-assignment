import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import neo4j from 'neo4j-driver';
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

  // ================================================================
  // API 13 — POST /api/posts
  // [Vũ Minh Châu] Tạo bài viết mới kèm hình ảnh và hashtags
  // ================================================================
  async createPost(userId: number, dto: CreatePostDto) {
    // --- PostgreSQL: Transaction chèn posts + hashtags + tagged_with ---
    const post = await this.prisma.$transaction(async (tx) => {
      // 1. Chèn bài viết mới vào bảng posts
      const newPost = await tx.posts.create({
        data: {
          caption: dto.caption,
          image_url: dto.image_url || null,
          status: 'active',
          user_id: userId,
        },
      });

      // 2. Xử lý hashtags nếu có
      if (dto.hashtags && dto.hashtags.length > 0) {
        for (const tagName of dto.hashtags) {
          const normalizedTag = tagName.toLowerCase().trim();
          if (!normalizedTag) continue;

          // Upsert hashtag: tạo mới nếu chưa có, bỏ qua nếu đã tồn tại
          const hashtag = await tx.hashtags.upsert({
            where: { tag_name: normalizedTag },
            update: {},
            create: { tag_name: normalizedTag },
          });

          // Tạo liên kết N-M trong bảng tagged_with
          await tx.tagged_with.create({
            data: {
              post_id: newPost.id,
              hashtag_id: hashtag.id,
            },
          });
        }
      }

      // 3. Trả về bài viết kèm thông tin đầy đủ
      return tx.posts.findUnique({
        where: { id: newPost.id },
        include: {
          user: {
            select: { id: true, username: true, full_name: true, avatar_url: true },
          },
          tagged_with: {
            include: {
              hashtag: { select: { id: true, tag_name: true } },
            },
          },
          _count: { select: { likes: true, comments: true } },
        },
      });
    });

    // --- Neo4j: Đồng bộ node Post và quan hệ POSTED ---
    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         CREATE (p:Post {postId: $postId})
         MERGE (u)-[:POSTED]->(p)`,
        {
          userId: neo4j.int(userId),
          postId: neo4j.int(post!.id),
        },
      );

      // Đồng bộ hashtags sang Neo4j
      if (dto.hashtags && dto.hashtags.length > 0) {
        for (const tagName of dto.hashtags) {
          const normalizedTag = tagName.toLowerCase().trim();
          if (!normalizedTag) continue;

          await this.neo4j.write(
            `MATCH (p:Post {postId: $postId})
             MERGE (h:Hashtag {name: $tagName})
             MERGE (p)-[:TAGGED_WITH]->(h)`,
            {
              postId: neo4j.int(post!.id),
              tagName: normalizedTag,
            },
          );
        }
      }
    } catch {
      // Neo4j sync thất bại không block response, chỉ log warning
    }

    return {
      id: post!.id,
      caption: post!.caption,
      image_url: post!.image_url,
      status: post!.status,
      created_at: post!.created_at,
      user: post!.user,
      hashtags: post!.tagged_with.map((tw) => tw.hashtag.tag_name),
      likes_count: post!._count.likes,
      comments_count: post!._count.comments,
    };
  }

  // ================================================================
  // API 14 — GET /api/posts
  // [Vũ Minh Châu] Lấy danh sách bài viết công khai (phân trang, search)
  // ================================================================
  async getPosts(query: PaginationDto, currentUserId?: number) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    // Xây dựng điều kiện WHERE
    const where: any = { status: 'active' as const };
    const conditions: any[] = [];

    if (query.keyword?.trim()) {
      const cleanKeyword = query.keyword.trim();
      const tagKeyword = cleanKeyword.replace(/^#/, '').trim();
      conditions.push({
        OR: [
          { caption: { contains: cleanKeyword, mode: 'insensitive' } },
          {
            tagged_with: {
              some: {
                hashtag: {
                  tag_name: { contains: tagKeyword || cleanKeyword, mode: 'insensitive' },
                },
              },
            },
          },
        ],
      });
    }

    if (query.hashtag?.trim()) {
      const tag = query.hashtag.replace(/^#/, '').trim();
      conditions.push({
        tagged_with: {
          some: {
            hashtag: {
              tag_name: { equals: tag, mode: 'insensitive' },
            },
          },
        },
      });
    }

    if (conditions.length > 0) {
      where.AND = conditions;
    }

    // Đếm tổng số bài viết thỏa điều kiện
    const total = await this.prisma.posts.count({ where });

    // Truy vấn danh sách bài viết với phân trang
    const posts = await this.prisma.posts.findMany({
      where,
      include: {
        user: {
          select: { id: true, username: true, full_name: true, avatar_url: true },
        },
        tagged_with: {
          include: {
            hashtag: { select: { id: true, tag_name: true } },
          },
        },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { created_at: 'desc' },
      skip,
      take: pageSize,
    });

    // Format kết quả trả về
    const items = posts.map((post) => ({
      id: post.id,
      caption: post.caption,
      image_url: post.image_url,
      status: post.status,
      created_at: post.created_at,
      user: post.user,
      hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
      likes_count: post._count.likes,
      comments_count: post._count.comments,
    }));

    return { items, total, pageIndex, pageSize };
  }

  // ================================================================
  // API 15 — GET /api/posts/:id
  // [Vũ Minh Châu] Lấy chi tiết một bài viết theo ID
  // ================================================================
  async getPostById(postId: number, currentUserId?: number) {
    const post = await this.prisma.posts.findFirst({
      where: { id: postId, status: 'active' },
      include: {
        user: {
          select: { id: true, username: true, full_name: true, avatar_url: true },
        },
        tagged_with: {
          include: {
            hashtag: { select: { id: true, tag_name: true } },
          },
        },
        _count: { select: { likes: true, comments: true } },
      },
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // Kiểm tra xem người dùng hiện tại đã like bài viết chưa
    let isLiked = false;
    if (currentUserId) {
      const like = await this.prisma.likes.findUnique({
        where: {
          user_id_post_id: { user_id: currentUserId, post_id: postId },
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
      hashtags: post.tagged_with.map((tw) => tw.hashtag.tag_name),
      likes_count: post._count.likes,
      comments_count: post._count.comments,
      is_liked: isLiked,
    };
  }

  // ================================================================
  // API 16 — PATCH /api/posts/:id
  // [Vũ Minh Châu] Chỉnh sửa nội dung bài viết (caption)
  // ================================================================
  async updatePost(postId: number, userId: number, dto: UpdatePostDto) {
    // Tìm bài viết cần cập nhật
    const post = await this.prisma.posts.findFirst({
      where: { id: postId, status: 'active' },
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // Kiểm tra quyền tác giả: chỉ chủ bài viết mới được sửa
    if (post.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa bài viết này');
    }

    // Thực hiện UPDATE chỉ cột caption
    const updated = await this.prisma.posts.update({
      where: { id: postId },
      data: { caption: dto.caption },
      include: {
        user: {
          select: { id: true, username: true, full_name: true, avatar_url: true },
        },
        tagged_with: {
          include: {
            hashtag: { select: { id: true, tag_name: true } },
          },
        },
        _count: { select: { likes: true, comments: true } },
      },
    });

    return {
      id: updated.id,
      caption: updated.caption,
      image_url: updated.image_url,
      status: updated.status,
      created_at: updated.created_at,
      user: updated.user,
      hashtags: updated.tagged_with.map((tw) => tw.hashtag.tag_name),
      likes_count: updated._count.likes,
      comments_count: updated._count.comments,
    };
  }

  // ================================================================
  // API 17 — DELETE /api/posts/:id
  // [Vũ Minh Châu] Xóa bài viết (cascade xóa comments, likes, tagged_with)
  // ================================================================
  async deletePost(postId: number, userId: number, userRole: string) {
    // Tìm bài viết cần xóa
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // Kiểm tra quyền: tác giả bài viết HOẶC tài khoản admin
    if (post.user_id !== userId && userRole !== 'admin') {
      throw new ForbiddenException('Bạn không có quyền xóa bài viết này');
    }

    // PostgreSQL: DELETE posts → cascade tự động xóa comments, likes, tagged_with
    await this.prisma.posts.delete({
      where: { id: postId },
    });

    // Neo4j: Xóa node Post và toàn bộ quan hệ liên quan (DETACH DELETE)
    try {
      await this.neo4j.write(
        `MATCH (p:Post {postId: $postId}) DETACH DELETE p`,
        { postId: neo4j.int(postId) },
      );
    } catch {
      // Neo4j sync thất bại không block response
    }

    return { success: true, message: 'Đã xóa bài viết thành công' };
  }

  // ================================================================
  // API 18 — GET /api/posts/:id/comments
  // [Vũ Minh Châu] Lấy danh sách bình luận của bài viết
  // ================================================================
  async getComments(postId: number, query: PaginationDto) {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;
    const skip = (pageIndex - 1) * pageSize;

    // Kiểm tra bài viết tồn tại
    const post = await this.prisma.posts.findFirst({
      where: { id: postId, status: 'active' },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // Đếm tổng số bình luận
    const total = await this.prisma.comments.count({
      where: { post_id: postId },
    });

    // Truy vấn bình luận với phân trang, JOIN users để lấy thông tin người bình luận
    const comments = await this.prisma.comments.findMany({
      where: { post_id: postId },
      include: {
        user: {
          select: { id: true, username: true, full_name: true, avatar_url: true },
        },
      },
      orderBy: { created_at: 'desc' },
      skip,
      take: pageSize,
    });

    return {
      items: comments.map((c) => ({
        id: c.id,
        content: c.content,
        created_at: c.created_at,
        user: c.user,
      })),
      total,
      pageIndex,
      pageSize,
    };
  }

  // ================================================================
  // API 19 — POST /api/posts/:id/comments
  // [Vũ Minh Châu] Thêm bình luận mới vào bài viết
  // ================================================================
  async addComment(postId: number, userId: number, dto: CreateCommentDto) {
    // Kiểm tra bài viết tồn tại và đang hoạt động
    const post = await this.prisma.posts.findFirst({
      where: { id: postId, status: 'active' },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    // Chèn bình luận mới vào bảng comments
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

    return {
      id: comment.id,
      content: comment.content,
      created_at: comment.created_at,
      user: comment.user,
    };
  }

  // ================================================================
  // API 20 — DELETE /api/comments/:id
  // [Vũ Minh Châu] Xóa bình luận
  // ================================================================
  async deleteComment(commentId: number, userId: number, userRole: string) {
    // Tìm bình luận kèm thông tin bài viết (để kiểm tra chủ bài viết)
    const comment = await this.prisma.comments.findUnique({
      where: { id: commentId },
      include: {
        post: { select: { user_id: true } },
      },
    });

    if (!comment) {
      throw new NotFoundException('Không tìm thấy bình luận');
    }

    // Kiểm tra quyền xóa: chủ bình luận, HOẶC chủ bài viết, HOẶC admin
    const isCommentOwner = comment.user_id === userId;
    const isPostOwner = comment.post.user_id === userId;
    const isAdmin = userRole === 'admin';

    if (!isCommentOwner && !isPostOwner && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này');
    }

    // Xóa bình luận khỏi bảng comments
    await this.prisma.comments.delete({
      where: { id: commentId },
    });

    return { success: true, message: 'Đã xóa bình luận thành công' };
  }
}
