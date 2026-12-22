import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from './token.service';
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    const token =
      typeof header === 'string' && /^Bearer (\S+)$/.exec(header)?.[1];
    if (!token) throw new UnauthorizedException('Требуется токен');
    request.user = await this.tokens.verify(token, 'access');
    return true;
  }
}
