import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';
import { ResponseMessage } from './common/decorators/response-message.decorator.js';

@ApiTags('Healthcheck')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Kiểm tra trạng thái máy chủ (Healthcheck)' })
  @ApiResponse({ status: 200, description: 'Máy chủ hoạt động bình thường' })
  @ResponseMessage('instaBK Backend đang hoạt động ổn định')
  getHealth() {
    return this.appService.getHealth();
  }
}
