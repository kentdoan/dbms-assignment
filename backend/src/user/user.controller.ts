import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { UserService } from './user.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../common/decorators/response-message.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('User Module [Đoàn Việt Đức]')
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('suggestions')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Đoàn Việt Đức] Gợi ý bạn bè Friend-of-Friends (Neo4j Graph)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 5 })
  @ApiResponse({ status: 200, description: 'Lấy gợi ý kết bạn thành công' })
  @ApiResponse({ status: 400, description: 'Giới hạn gợi ý không hợp lệ' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  @ResponseMessage('Lấy danh sách gợi ý kết bạn thành công')
  async getSuggestions(
    @CurrentUser('userId') userId: number,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit =
      limit === undefined
        ? 5
        : limit.trim() === ''
          ? Number.NaN
          : Number(limit);
    return this.userService.getSuggestions(userId, parsedLimit);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: '[Đoàn Việt Đức] Lấy hồ sơ công khai của người dùng' })
  @ApiParam({ name: 'id', description: 'ID người dùng', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy hồ sơ thành công' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy người dùng' })
  @ResponseMessage('Lấy thông tin hồ sơ người dùng thành công')
  async getProfile(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') currentUserId?: number,
  ) {
    return this.userService.getProfile(id, currentUserId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Đoàn Việt Đức] Cập nhật thông tin hồ sơ của bản thân' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  @ResponseMessage('Cập nhật hồ sơ thành công')
  async updateProfile(
    @CurrentUser('userId') userId: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Public()
  @Get(':id/followers')
  @ApiOperation({ summary: '[Đoàn Việt Đức] Lấy danh sách người theo dõi (Followers)' })
  @ApiParam({ name: 'id', description: 'ID người dùng', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy danh sách followers thành công' })
  @ResponseMessage('Lấy danh sách người theo dõi thành công')
  async getFollowers(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: PaginationDto,
  ) {
    return this.userService.getFollowers(id, query);
  }

  @Public()
  @Get(':id/following')
  @ApiOperation({ summary: '[Đoàn Việt Đức] Lấy danh sách đang theo dõi (Following)' })
  @ApiParam({ name: 'id', description: 'ID người dùng', type: Number })
  @ApiResponse({ status: 200, description: 'Lấy danh sách following thành công' })
  @ResponseMessage('Lấy danh sách đang theo dõi thành công')
  async getFollowing(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: PaginationDto,
  ) {
    return this.userService.getFollowing(id, query);
  }

  @Post(':id/follow')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Đoàn Việt Đức] Theo dõi người dùng (Đồng bộ PostgreSQL & Neo4j)' })
  @ApiParam({ name: 'id', description: 'ID người dùng cần theo dõi', type: Number })
  @ApiResponse({ status: 200, description: 'Theo dõi thành công' })
  @ApiResponse({ status: 400, description: 'Tự theo dõi chính mình' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy người dùng' })
  @ApiResponse({ status: 409, description: 'Đã theo dõi trước đó' })
  @ResponseMessage('Theo dõi người dùng thành công')
  async follow(
    @CurrentUser('userId') followerId: number,
    @Param('id', ParseIntPipe) followeeId: number,
  ) {
    return this.userService.followUser(followerId, followeeId);
  }

  @Delete(':id/follow')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Đoàn Việt Đức] Bỏ theo dõi người dùng (Đồng bộ PostgreSQL & Neo4j)' })
  @ApiParam({ name: 'id', description: 'ID người dùng cần bỏ theo dõi', type: Number })
  @ApiResponse({ status: 200, description: 'Hủy theo dõi thành công' })
  @ApiResponse({ status: 404, description: 'Chưa từng theo dõi người dùng này' })
  @ResponseMessage('Bỏ theo dõi người dùng thành công')
  async unfollow(
    @CurrentUser('userId') followerId: number,
    @Param('id', ParseIntPipe) followeeId: number,
  ) {
    return this.userService.unfollowUser(followerId, followeeId);
  }
}
