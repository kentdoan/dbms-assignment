import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateAuthDto {
  @ApiProperty({ example: 'vietduc@instabk.vn', description: 'Địa chỉ email' })
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @IsNotEmpty({ message: 'Email không được để trống' })
  email!: string;

  @ApiProperty({ example: 'vietduc', description: 'Tên định danh username' })
  @IsString({ message: 'Username phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Username không được để trống' })
  @MinLength(3, { message: 'Username phải có ít nhất 3 ký tự' })
  @MaxLength(50, { message: 'Username tối đa 50 ký tự' })
  @Matches(/^[a-zA-Z0-9._]+$/, {
    message: 'Username chỉ được chứa chữ cái, chữ số, dấu chấm và dấu gạch dưới',
  })
  username!: string;

  @ApiProperty({ example: 'Password123@', description: 'Mật khẩu (tối thiểu 6 ký tự)' })
  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password!: string;

  @ApiPropertyOptional({ example: 'Đoàn Việt Đức', description: 'Họ và tên đầy đủ' })
  @IsOptional()
  @IsString()
  full_name?: string;
}
