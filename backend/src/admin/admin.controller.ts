import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { AdminService } from './admin.service.js';
import { UpdateAdminDto } from './dto/update-admin.dto.js';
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
  @ApiOperation({ summary: '[Nguyễn Tuấn Anh] Lấy danh sách tất cả tài khoản trong hệ thống' })
  @ApiResponse({ status: 200, description: 'Lấy danh sách thành công' })
  @ApiResponse({ status: 403, description: 'Chỉ Admin mới có quyền truy cập' })
  @ResponseMessage('Lấy danh sách người dùng thành công')
  async getUsers(@Query() query: PaginationDto) {
    return this.adminService.getUsers(query);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: '[Nguyễn Tuấn Anh] Khóa hoặc mở khóa tài khoản người dùng' })
  @ApiParam({ name: 'id', description: 'ID tài khoản (Account ID)', type: Number })
  @ApiResponse({ status: 200, description: 'Cập nhật trạng thái thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy tài khoản' })
  @ResponseMessage('Cập nhật trạng thái tài khoản thành công')
  async updateUserStatus(
    @Param('id', ParseIntPipe) accountId: number,
    @Body() dto: UpdateAdminDto,
  ) {
    return this.adminService.updateUserStatus(accountId, dto);
  }

  @Get('posts')
  @ApiOperation({ summary: '[Nguyễn Tuấn Anh] Quản lý danh sách bài viết toàn hệ thống' })
  @ApiResponse({ status: 200, description: 'Lấy danh sách bài viết thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ResponseMessage('Lấy danh sách bài viết quản trị thành công')
  async getPosts(@Query() query: PaginationDto) {
    return this.adminService.getPosts(query);
  }

  @Get('analytics/overview')
  @ApiOperation({ summary: '[Nguyễn Tuấn Anh] Thống kê tổng quan hệ thống (PostgreSQL Aggregations)' })
  @ApiResponse({ status: 200, description: 'Lấy báo cáo thống kê thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền Admin' })
  @ResponseMessage('Lấy dữ liệu thống kê tổng quan thành công')
  async getAnalyticsOverview() {
    return this.adminService.getAnalyticsOverview();
  }
}
