import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: any) => {
          let token = request?.cookies?.accessToken;
          if (!token) {
            token = ExtractJwt.fromAuthHeaderAsBearerToken()(request);
          }
          return token;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'instabk_super_secret_jwt_key_2026'),
    });
  }

  async validate(payload: any) {
    if (!payload?.id || payload.tokenType !== 'access') {
      throw new UnauthorizedException('Access token không hợp lệ');
    }

    const account = await this.prisma.accounts.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        user_id: true,
        user: { select: { username: true } },
      },
    });

    if (!account) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    if (account.status === 'banned') {
      throw new ForbiddenException(
        'Tài khoản của bạn đã bị khóa bởi Quản trị viên',
      );
    }

    return {
      accountId: account.id,
      userId: account.user_id,
      email: account.email,
      role: account.role,
      username: account.user.username,
    };
  }
}
