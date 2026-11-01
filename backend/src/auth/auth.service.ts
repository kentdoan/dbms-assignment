import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * [Đoàn Việt Đức] Đăng ký tài khoản người dùng mới
   */
  async register(dto: RegisterDto) {
    // TODO: [Đoàn Việt Đức] Băm mật khẩu bcrypt, chèn users + accounts trong PostgreSQL transaction, đồng bộ node (:User) lên Neo4j
    return null;
  }

  /**
   * [Đoàn Việt Đức] Đăng nhập vào hệ thống
   */
  async login(dto: LoginDto) {
    // TODO: [Đoàn Việt Đức] Kiểm tra email, so khớp mật khẩu bcrypt, kiểm tra trạng thái active/banned, ký JWT tokens
    const dummyPayload = { id: 1, userId: 1, email: dto.email, role: 'user', username: 'vietduc' };
    const accessToken = this.jwtService.sign(dummyPayload);
    const refreshToken = this.jwtService.sign(dummyPayload, { expiresIn: '7d' });

    return {
      accessToken,
      refreshToken,
      user: dummyPayload,
    };
  }

  /**
   * [Đoàn Việt Đức] Cấp mới Access Token bằng Refresh Token
   */
  async refresh(dto: RefreshTokenDto) {
    // TODO: [Đoàn Việt Đức] Xác thực refresh token và cấp lại access token mới
    return {
      accessToken: 'sample_new_access_token',
    };
  }

  /**
   * [Đoàn Việt Đức] Đăng xuất khỏi hệ thống
   */
  async logout() {
    // TODO: [Đoàn Việt Đức] Xử lý hủy phiên đăng nhập / thu hồi token
    return { success: true };
  }

  /**
   * [Đoàn Việt Đức] Lấy thông tin tài khoản phiên hiện tại
   */
  async getMe(userId: number) {
    // TODO: [Đoàn Việt Đức] Truy vấn thông tin tài khoản và người dùng từ PostgreSQL
    return null;
  }
}
