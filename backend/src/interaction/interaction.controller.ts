import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { InteractionService } from './interaction.service.js';
import { LikeResponseDto } from './dto/like-response.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../common/decorators/response-message.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('Interaction Module [Nguyễn Trung Nguyên & Vũ Minh Châu]')
@Controller()
export class InteractionController {
  constructor(private readonly interactionService: InteractionService) {}

  @Post('posts/:id/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Thích bài viết (Đồng bộ PostgreSQL & Neo4j)' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Thích thành công', type: LikeResponseDto })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ApiResponse({ status: 409, description: 'Đã thích bài viết trước đó' })
  @ResponseMessage('Đã thích bài viết thành công')
  async like(
    @Param('id', ParseIntPipe) postId: number,
    @CurrentUser('userId') userId: number,
  ) {
    return this.interactionService.likePost(userId, postId);
  }

  @Delete('posts/:id/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Bỏ thích bài viết (Đồng bộ PostgreSQL & Neo4j)' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Bỏ thích thành công', type: LikeResponseDto })
  @ApiResponse({ status: 404, description: 'Chưa thích bài viết này' })
  @ResponseMessage('Đã bỏ thích bài viết thành công')
  async unlike(
    @Param('id', ParseIntPipe) postId: number,
    @CurrentUser('userId') userId: number,
  ) {
    return this.interactionService.unlikePost(userId, postId);
  }

  @Public()
  @Get('posts/:id/likes')
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Lấy danh sách người đã thích bài viết' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
  @ResponseMessage('Lấy danh sách người thích bài viết thành công')
  async getLikes(
    @Param('id', ParseIntPipe) postId: number,
    @Query() query: PaginationDto,
  ) {
    return this.interactionService.getLikes(postId, query);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Vũ Minh Châu] Xóa bình luận (Chủ bình luận, chủ bài viết, hoặc Admin)' })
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
    return this.interactionService.deleteComment(commentId, userId, role);
  }
}
