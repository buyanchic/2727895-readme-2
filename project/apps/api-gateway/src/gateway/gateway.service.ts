import {
  BadGatewayException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Post, PublicUser } from '@project/shared-types';
type Service = 'users' | 'blog' | 'files';
@Injectable()
export class GatewayService {
  constructor(private readonly config: ConfigService) {}
  private base(service: Service) {
    const map = {
      users: ['USERS_URL', 'http://localhost:3001/api'],
      blog: ['BLOG_URL', 'http://localhost:3002/api'],
      files: ['FILES_URL', 'http://localhost:3003/api'],
    };
    const [key, fallback] = map[service];
    return (this.config.get<string>(key) ?? fallback).replace(/\/$/, '');
  }
  async response(
    service: Service,
    path: string,
    method = 'GET',
    body?: unknown,
    authorization?: string,
  ) {
    let response: Response;
    try {
      response = await fetch(this.base(service) + path, {
        method,
        headers: {
          ...(authorization ? { authorization } : {}),
          ...(body !== undefined && !(body instanceof FormData)
            ? { 'content-type': 'application/json' }
            : {}),
        },
        body:
          body === undefined
            ? undefined
            : body instanceof FormData
              ? body
              : JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      });
    } catch {
      throw new BadGatewayException('Сервис временно недоступен');
    }
    if (!response.ok) {
      const data = await response
        .json()
        .catch(() => ({ message: 'Ошибка сервиса' }));
      throw new HttpException(data, response.status);
    }
    return response;
  }
  async call<T = unknown>(
    service: Service,
    path: string,
    method = 'GET',
    body?: unknown,
    authorization?: string,
  ): Promise<T> {
    const response = await this.response(
      service,
      path,
      method,
      body,
      authorization,
    );
    return response.status === 204
      ? (undefined as T)
      : ((await response.json()) as T);
  }
  async identity(authorization?: string): Promise<PublicUser> {
    if (!authorization || !/^Bearer \S+$/.test(authorization))
      throw new UnauthorizedException();
    return this.call<PublicUser>(
      'users',
      '/users/check',
      'GET',
      undefined,
      authorization,
    );
  }
  async owner(id: string, authorization?: string) {
    const user = await this.identity(authorization);
    if (user.id !== id) throw new ForbiddenException();
    return user;
  }
  async publicPost(id: string, authorization?: string) {
    const post = await this.call<Post>(
      'blog',
      '/posts/' + encodeURIComponent(id),
    );
    if (post.status === 'draft') {
      if (!authorization) throw new NotFoundException();
      const user = await this.identity(authorization);
      if (user.id !== post.authorId) throw new NotFoundException();
    }
    const author = await this.call<PublicUser>(
      'users',
      '/users/' + encodeURIComponent(post.authorId),
    ).catch((error) => {
      if (
        error instanceof NotFoundException ||
        (error instanceof HttpException && error.getStatus() === 404)
      )
        return null;
      throw error;
    });
    return {
      ...post,
      author: author
        ? { id: author.id, name: author.name, avatarId: author.avatarId }
        : null,
    };
  }
}
