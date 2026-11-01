import { ApiProperty } from '@nestjs/swagger';

export class UserSummaryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'vietduc' })
  username: string;

  @ApiProperty({ example: 'user@instabk.vn' })
  email: string;

  @ApiProperty({ example: 'Đoàn Việt Đức' })
  full_name: string | null;

  @ApiProperty({ example: 'user', enum: ['user', 'admin'] })
  role: string;
}

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOi...' })
  accessToken: string;

  @ApiProperty({ example: 'eyJhbGciOi...' })
  refreshToken: string;

  @ApiProperty({ type: UserSummaryDto })
  user: UserSummaryDto;
}
