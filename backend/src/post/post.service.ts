import { Injectable } from '@nestjs/common';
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

  /**
   * [Vũ Minh Châu] Tạo bài viết mới kèm hình ảnh và hashtags
   */
  async createPost(userId: number, dto: CreatePostDto) {
    // TODO: [Vũ Minh Châu] Chèn bài viết vào bảng posts, xử lý hashtags và bảng tagged_with trong transaction PostgreSQL
    // Tùy chọn: Đồng bộ node (:Post) và quan hệ (:User)-[:POSTED]->(:Post) sang Neo4j
    return null;
  }

  /**
   * [Vũ Minh Châu] Lấy danh sách bài viết công khai
   */
  async getPosts(query: PaginationDto, currentUserId?: number) {
    // TODO: [Vũ Minh Châu] Truy vấn danh sách bài viết từ bảng posts (WHERE status = 'active'), JOIN users, đếm likes và comments
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Vũ Minh Châu] Lấy chi tiết một bài viết theo ID
   */
  async getPostById(postId: number, currentUserId?: number) {
    // TODO: [Vũ Minh Châu] Lấy chi tiết bài viết postId từ PostgreSQL kèm thông tin tác giả, hashtags, số like
    return null;
  }

  /**
   * [Vũ Minh Châu] Chỉnh sửa nội dung bài viết
   */
  async updatePost(postId: number, userId: number, dto: UpdatePostDto) {
    // TODO: [Vũ Minh Châu] Kiểm tra quyền tác giả (user_id === userId) và thực hiện UPDATE posts
    return null;
  }

  /**
   * [Vũ Minh Châu] Xóa bài viết
   */
  async deletePost(postId: number, userId: number, userRole: string) {
    // TODO: [Vũ Minh Châu] Kiểm tra quyền tác giả hoặc role admin. Thực hiện DELETE posts (cascade tự động xóa comments, likes)
    return { success: true };
  }

  /**
   * [Vũ Minh Châu] Lấy danh sách bình luận của bài viết
   */
  async getComments(postId: number, query: PaginationDto) {
    // TODO: [Vũ Minh Châu] Truy vấn bảng comments (WHERE post_id = postId) JOIN users để lấy thông tin người bình luận
    return {
      items: [],
      total: 0,
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 10,
    };
  }

  /**
   * [Vũ Minh Châu] Thêm bình luận mới vào bài viết
   */
  async addComment(postId: number, userId: number, dto: CreateCommentDto) {
    // TODO: [Vũ Minh Châu] Chèn bình luận mới vào bảng comments trong PostgreSQL
    return null;
  }

  /**
   * [Vũ Minh Châu] Xóa bình luận
   */
  async deleteComment(commentId: number, userId: number, userRole: string) {
    // TODO: [Vũ Minh Châu] Kiểm tra quyền (chủ comment, chủ bài viết, hoặc admin) và DELETE comments
    return { success: true };
  }
}
