import {
  Controller,
  Get,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { FeedService } from './feed.service.js';
import { PaginationDto } from '../common/dto/pagination.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../common/decorators/response-message.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('Feed Module [Nguyễn Trung Nguyên]')
@Controller()
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get('feed')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Lấy dòng thời gian cá nhân (Home Feed - JOIN)' })
  @ApiResponse({ status: 200, description: 'Lấy dòng thời gian thành công' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  @ResponseMessage('Lấy dòng thời gian cá nhân thành công')
  async getHomeFeed(
    @CurrentUser('userId') userId: number,
    @Query() query: PaginationDto,
  ) {
    return this.feedService.getHomeFeed(userId, query);
  }

  @Public()
  @Get('feed/explore')
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Khám phá bài viết thịnh hành (Explore Feed - Subquery)' })
  @ApiResponse({ status: 200, description: 'Lấy khám phá thành công' })
  @ResponseMessage('Lấy danh sách bài viết khám phá thành công')
  async getExploreFeed(
    @Query() query: PaginationDto,
    @CurrentUser('userId') currentUserId?: number,
  ) {
    return this.feedService.getExploreFeed(query, currentUserId);
  }

  @Public()
  @Get('hashtags/trending')
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Top hashtag thịnh hành (Aggregation GROUP BY)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({ status: 200, description: 'Lấy top hashtags thành công' })
  @ResponseMessage('Lấy danh sách hashtag thịnh hành thành công')
  async getTrendingHashtags(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.feedService.getTrendingHashtags(limit);
  }

  @Get('feed/suggestions')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Nguyễn Trung Nguyên] Gợi ý bạn bè Friend-of-Friends qua đồ thị Neo4j' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 5 })
  @ApiResponse({ status: 200, description: 'Lấy gợi ý kết bạn thành công' })
  @ApiResponse({ status: 401, description: 'Chưa đăng nhập' })
  @ResponseMessage('Lấy danh sách gợi ý kết bạn thành công')
  async getSuggestions(
    @CurrentUser('userId') userId: number,
    @Query('limit', new DefaultValuePipe(5), ParseIntPipe) limit: number,
  ) {
    return this.feedService.getSuggestions(userId, limit);
  }
}
