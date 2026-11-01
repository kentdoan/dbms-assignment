import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'vietduc', description: 'Tên định danh username' })
  @IsString()
  @IsNotEmpty({ message: 'Username không được để trống' })
  username!: string;

  @ApiPropertyOptional({ example: 'Đoàn Việt Đức', description: 'Họ và tên đầy đủ' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  full_name?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg', description: 'URL ảnh đại diện' })
  @IsOptional()
  @IsString()
  avatar_url?: string;

  @ApiPropertyOptional({ example: 'Backend Engineer', description: 'Tiểu sử cá nhân' })
  @IsOptional()
  @IsString()
  bio?: string;
}
