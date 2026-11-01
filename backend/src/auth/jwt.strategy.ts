import { Injectable, UnauthorizedException } from '@nestjs/common';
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
    // payload contains { id: account.id, userId: account.user_id, role: account.role, email: account.email }
    const account = await this.prisma.accounts.findUnique({
      where: { id: payload.id },
      include: { user: true },
    });

    if (!account || account.status === 'banned') {
      throw new UnauthorizedException('Tài khoản không hợp lệ hoặc đã bị khóa');
    }

    return {
      accountId: account.id,
      userId: account.user_id,
      email: account.email,
      role: account.role,
      username: account.user.username,
      fullName: account.user.full_name,
    };
  }
}
