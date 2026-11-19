import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcrypt';
import neo4j from 'neo4j-driver';
import { PrismaService } from '../prisma/prisma.service.js';
import { Neo4jService } from '../neo4j/neo4j.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

@Injectable()
export class AuthService {
  private readonly tokenBlacklist = new Set<string>();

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
    const existingAccount = await this.prisma.accounts.findUnique({
      where: { email: dto.email },
    });
    if (existingAccount) {
      throw new ConflictException(
        'Email hoặc Username đã tồn tại trong hệ thống',
      );
    }

    const existingUser = await this.prisma.users.findUnique({
      where: { username: dto.username },
    });
    if (existingUser) {
      throw new ConflictException(
        'Email hoặc Username đã tồn tại trong hệ thống',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const { newUser, newAccount } = await this.prisma.$transaction(
      async (tx) => {
        const user = await tx.users.create({
          data: {
            username: dto.username,
            full_name: dto.full_name || null,
          },
        });

        const account = await tx.accounts.create({
          data: {
            email: dto.email,
            password_hash: hashedPassword,
            role: 'user',
            status: 'active',
            user_id: user.id,
          },
        });

        return { newUser: user, newAccount: account };
      },
    );

    try {
      await this.neo4j.write(
        `MERGE (u:User {userId: $userId})
         SET u.username = $username`,
        {
          userId: neo4j.int(newUser.id),
          username: newUser.username,
        },
      );
    } catch (error) {
      await this.prisma.users.delete({ where: { id: newUser.id } });
      throw error;
    }

    const { accessToken, refreshToken } = this.signTokenPair(
      this.buildJwtPayload(newAccount, newUser),
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newAccount.email,
        full_name: newUser.full_name,
        role: newAccount.role,
      },
    };
  }

  /**
   * [Đoàn Việt Đức] Đăng nhập vào hệ thống
   */
  async login(dto: LoginDto) {
    const account = await this.prisma.accounts.findUnique({
      where: { email: dto.email },
      include: { user: true },
    });

    if (!account) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isMatch = await bcrypt.compare(dto.password, account.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (account.status === 'banned') {
      throw new ForbiddenException(
        'Tài khoản của bạn đã bị khóa bởi Quản trị viên',
      );
    }

    const { accessToken, refreshToken } = this.signTokenPair(
      this.buildJwtPayload(account, account.user),
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: account.user.id,
        username: account.user.username,
        email: account.email,
        full_name: account.user.full_name,
        role: account.role,
      },
    };
  }

  /**
   * [Đoàn Việt Đức] Cấp mới Access Token bằng Refresh Token
   */
  async refresh(dto: RefreshTokenDto) {
    if (this.tokenBlacklist.has(dto.refreshToken)) {
      throw new UnauthorizedException(
        'Refresh token không hợp lệ hoặc đã hết hạn',
      );
    }

    const payload = this.verifyRefreshToken(dto.refreshToken);

    const account = await this.prisma.accounts.findUnique({
      where: { id: payload.id },
      include: { user: true },
    });

    if (!account || account.status === 'banned') {
      throw new UnauthorizedException(
        'Refresh token không hợp lệ hoặc đã hết hạn',
      );
    }

    const accessToken = this.signAccessToken(
      this.buildJwtPayload(account, account.user),
    );

    return { accessToken };
  }

  /**
   * [Đoàn Việt Đức] Đăng xuất khỏi hệ thống
   */
  async logout(userId: number, refreshToken?: string) {
    const account = await this.prisma.accounts.findUnique({
      where: { user_id: userId },
    });

    if (!account) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    if (refreshToken) {
      const payload = this.verifyRefreshToken(refreshToken);

      if (payload.userId !== userId) {
        throw new UnauthorizedException(
          'Refresh token không thuộc về tài khoản hiện tại',
        );
      }

      this.tokenBlacklist.add(refreshToken);
    }

    return { success: true };
  }

  private buildJwtPayload(
    account: { id: number; email: string; role: string },
    user: { id: number; username: string },
  ) {
    return {
      id: account.id,
      userId: user.id,
      email: account.email,
      role: account.role,
      username: user.username,
    };
  }

  private signAccessToken(payload: ReturnType<AuthService['buildJwtPayload']>) {
    return this.jwtService.sign({ ...payload, tokenType: 'access' });
  }

  private signTokenPair(payload: ReturnType<AuthService['buildJwtPayload']>) {
    const accessToken = this.signAccessToken(payload);
    const refreshToken = this.jwtService.sign(
      { ...payload, tokenType: 'refresh' },
      { expiresIn: '7d' },
    );
    return { accessToken, refreshToken };
  }

  private verifyRefreshToken(token: string): any {
    let payload: any;
    try {
      payload = this.jwtService.verify(token);
    } catch {
      throw new UnauthorizedException(
        'Refresh token không hợp lệ hoặc đã hết hạn',
      );
    }

    if (payload?.tokenType !== 'refresh') {
      throw new UnauthorizedException(
        'Refresh token không hợp lệ hoặc đã hết hạn',
      );
    }

    return payload;
  }

  /**
   * [Đoàn Việt Đức] Lấy thông tin tài khoản phiên hiện tại
   */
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

    if (!user || !user.account) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    return {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      avatar_url: user.avatar_url,
      bio: user.bio,
      account: user.account,
    };
  }
}
