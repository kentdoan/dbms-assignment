import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { PostService } from './post.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../common/decorators/response-message.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('Post Module [Vũ Minh Châu]')
@Controller()
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Post('posts')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Tạo bài viết mới' })
  @ApiResponse({ status: 201, description: 'Tạo bài viết thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu không hợp lệ' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  @ResponseMessage('Tạo bài viết thành công')
  async createPost(
    @CurrentUser('userId') userId: number,
    @Body() dto: CreatePostDto,
  ) {
    return this.postService.createPost(userId, dto);
  }

  @Public()
  @Get('posts')
  @ApiOperation({ summary: '[Vũ Minh Châu] Lấy danh sách bài viết (phân trang)' })
  @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
  @ResponseMessage('Lấy danh sách bài viết thành công')
  async getPosts(
    @Query() query: PaginationDto,
    @CurrentUser('userId') currentUserId?: number,
  ) {
    return this.postService.getPosts(query, currentUserId);
  }

  @Public()
  @Get('posts/:id')
  @ApiOperation({ summary: '[Vũ Minh Châu] Lấy chi tiết một bài viết theo ID' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy bài viết thành công' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Lấy chi tiết bài viết thành công')
  async getPostById(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') currentUserId?: number,
  ) {
    return this.postService.getPostById(id, currentUserId);
  }

  @Patch('posts/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Chỉnh sửa nội dung bài viết' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Chỉnh sửa thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền sửa bài viết này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Cập nhật bài viết thành công')
  async updatePost(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postService.updatePost(id, userId, dto);
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Xóa bài viết' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Xóa thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Xóa bài viết thành công')
  async deletePost(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.postService.deletePost(id, userId, role);
  }

  @Public()
  @Get('posts/:id/comments')
  @ApiOperation({ summary: '[Vũ Minh Châu] Lấy danh sách bình luận của bài viết' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy bình luận thành công' })
  @ResponseMessage('Lấy danh sách bình luận thành công')
  async getComments(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: PaginationDto,
  ) {
    return this.postService.getComments(id, query);
  }

  @Post('posts/:id/comments')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Thêm bình luận mới vào bài viết' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 201, description: 'Bình luận thành công' })
  @ApiResponse({ status: 400, description: 'Nội dung bình luận trống' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Đăng bình luận thành công')
  async addComment(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
    @Body() dto: CreateCommentDto,
  ) {
    return this.postService.addComment(id, userId, dto);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Xóa bình luận' })
  @ApiParam({ name: 'id', description: 'ID bình luận', type: Number })
  @ApiResponse({ status: 200, description: 'Xóa bình luận thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bình luận' })
  @ResponseMessage('Đã xóa bình luận thành công')
  async deleteComment(
    @Param('id', ParseIntPipe) commentId: number,
    @CurrentUser('userId') userId: number,
    @CurrentUser('role') role: string,
  ) {
    return this.postService.deleteComment(commentId, userId, role);
  }
}
