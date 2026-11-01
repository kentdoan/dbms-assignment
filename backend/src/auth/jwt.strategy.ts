import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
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
    return {
      accountId: payload.id,
      userId: payload.userId || payload.id,
      email: payload.email,
      role: payload.role || 'user',
      username: payload.username,
    };
  }
}
