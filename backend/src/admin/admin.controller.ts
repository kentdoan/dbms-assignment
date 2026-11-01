import {
  Controller,
  Get,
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
import { AdminService } from './admin.service.js';
import { UpdateUserStatusDto, UpdatePostStatusDto, AnalyticsOverviewDto } from './dto/update-status.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ResponseMessage } from '../common/decorators/response-message.decorator.js';

@ApiTags('Admin Module [Nguyễn Tuấn Anh]')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'Lấy danh sách tất cả tài khoản người dùng trong hệ thống' })
  @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
  @ApiResponse({ status: 403, description: 'Chỉ Admin mới có quyền truy cập' })
  @ResponseMessage('Lấy danh sách người dùng thành công')
  async getUsers(@Query() query: PaginationDto) {
    return this.adminService.getUsers(query);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Khóa hoặc kích hoạt lại tài khoản người dùng' })
  @ApiParam({ name: 'id', description: 'ID tài khoản (Account ID)', type: Number })
  @ApiResponse({ status: 200, description: 'Cập nhật trạng thái thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy tài khoản' })
  @ResponseMessage('Cập nhật trạng thái tài khoản thành công')
  async updateUserStatus(
    @Param('id', ParseIntPipe) accountId: number,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateUserStatus(accountId, dto);
  }

  @Get('posts')
  @ApiOperation({ summary: 'Quản lý danh sách bài viết toàn hệ thống (kể cả bài bị banned)' })
  @ApiResponse({ status: 200, description: 'Lấy danh sách bài viết thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ResponseMessage('Lấy danh sách bài viết quản trị thành công')
  async getPosts(@Query() query: PaginationDto) {
    return this.adminService.getPosts(query);
  }

  @Patch('posts/:id/status')
  @ApiOperation({ summary: 'Cập nhật trạng thái bài viết (Ẩn / Khóa bài viết vi phạm)' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Cập nhật trạng thái thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Cập nhật trạng thái bài viết thành công')
  async updatePostStatus(
    @Param('id', ParseIntPipe) postId: number,
    @Body() dto: UpdatePostStatusDto,
  ) {
    return this.adminService.updatePostStatus(postId, dto);
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xóa vĩnh viễn bài viết vi phạm khỏi hệ thống' })
  @ApiParam({ name: 'id', description: 'ID bài viết', type: Number })
  @ApiResponse({ status: 200, description: 'Xóa bài viết thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bài viết' })
  @ResponseMessage('Đã xóa vĩnh viễn bài viết thành công')
  async deletePost(@Param('id', ParseIntPipe) postId: number) {
    return this.adminService.deletePost(postId);
  }

  @Get('analytics/overview')
  @ApiOperation({ summary: 'Thống kê tổng quan hệ thống (PostgreSQL Aggregations)' })
  @ApiResponse({ status: 200, description: 'Lấy báo cáo thống kê thành công', type: AnalyticsOverviewDto })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ResponseMessage('Lấy dữ liệu thống kê tổng quan thành công')
  async getAnalyticsOverview() {
    return this.adminService.getAnalyticsOverview();
  }
}
