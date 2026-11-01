import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly neo4j: Neo4jService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existingAccount = await this.prisma.accounts.findUnique({
      where: { email: dto.email },
    });
    if (existingAccount) {
      throw new ConflictException('Email đã tồn tại trong hệ thống');
    }

    const existingUser = await this.prisma.users.findUnique({
      where: { username: dto.username },
    });
    if (existingUser) {
      throw new ConflictException('Username đã được sử dụng');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    // PostgreSQL Transaction: create users + accounts
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.users.create({
        data: {
          username: dto.username,
          full_name: dto.full_name || null,
        },
      });

      const account = await tx.accounts.create({
        data: {
          email: dto.email,
          password_hash: passwordHash,
          role: 'user',
          status: 'active',
          user_id: user.id,
        },
      });

      return { user, account };
    });

    // Neo4j Node synchronization: (:User {userId, username})
    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         SET u.username = $username`,
        { userId: result.user.id, username: result.user.username },
      );
    } catch (err) {
      // Non-blocking catch for graph sync
    }

    return this.generateTokens(result.account, result.user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const account = await this.prisma.accounts.findUnique({
      where: { email: dto.email },
      include: { user: true },
    });

    if (!account) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (account.status === 'banned') {
      throw new ForbiddenException('Tài khoản của bạn đã bị khóa bởi Quản trị viên');
    }

    const isMatch = await bcrypt.compare(dto.password, account.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    return this.generateTokens(account, account.user);
  }

  async refresh(dto: RefreshTokenDto): Promise<{ accessToken: string }> {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>('JWT_SECRET', 'instabk_super_secret_jwt_key_2026'),
      });

      const account = await this.prisma.accounts.findUnique({
        where: { id: payload.id },
        include: { user: true },
      });

      if (!account || account.status === 'banned') {
        throw new UnauthorizedException('Token không hợp lệ hoặc tài khoản đã bị khóa');
      }

      const newAccessToken = this.jwtService.sign(
        {
          id: account.id,
          userId: account.user_id,
          role: account.role,
          email: account.email,
          username: account.user.username,
        },
        { expiresIn: '1d' },
      );

      return { accessToken: newAccessToken };
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn');
    }
  }

  async logout(): Promise<{ success: boolean }> {
    return { success: true };
  }

  async getMe(userId: number) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        account: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            created_at: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    return user;
  }

  private generateTokens(account: any, user: any): AuthResponseDto {
    const payload = {
      id: account.id,
      userId: account.user_id,
      role: account.role,
      email: account.email,
      username: user.username,
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1d' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: account.email,
        full_name: user.full_name,
        role: account.role,
      },
    };
  }
}
