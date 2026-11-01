import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';

export class CreateAdminDto {
  @ApiProperty({ example: 'banned', enum: ['active', 'banned'], description: 'Trạng thái tài khoản hoặc bài viết' })
  @IsEnum(['active', 'banned'], { message: 'Trạng thái phải là active hoặc banned' })
  @IsNotEmpty({ message: 'Trạng thái không được để trống' })
  status!: 'active' | 'banned';
}
