import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
type Claims = { sub: string; type: 'access' | 'refresh'; jti: string };
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}
  async issue(id: string) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: id, type: 'access', jti: randomUUID() },
        {
          secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
          expiresIn: 900,
          algorithm: 'HS256',
          issuer: 'readme',
        },
      ),
      this.jwt.signAsync(
        { sub: id, type: 'refresh', jti: randomUUID() },
        {
          secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
          expiresIn: 60 * 60 * 24 * 7,
          algorithm: 'HS256',
          issuer: 'readme',
        },
      ),
    ]);
    return { accessToken, refreshToken };
  }
  async verify(token: string, type: 'access' | 'refresh') {
    try {
      const claims = await this.jwt.verifyAsync<Claims>(token, {
        secret: this.config.getOrThrow(
          type === 'access' ? 'JWT_ACCESS_SECRET' : 'JWT_REFRESH_SECRET',
        ),
        algorithms: ['HS256'],
        issuer: 'readme',
      });
      if (claims.type !== type || typeof claims.sub !== 'string')
        throw new Error('Invalid claims');
      return claims;
    } catch {
      throw new UnauthorizedException('Недействительный токен');
    }
  }
}
