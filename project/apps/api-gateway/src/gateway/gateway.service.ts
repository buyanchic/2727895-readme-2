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
type Service = 'users' | 'blog' | 'files' | 'notify';
@Injectable()
export class GatewayService {
  constructor(private readonly config: ConfigService) {}
  private base(service: Service) {
    const map = {
      users: ['USERS_URL', 'http://localhost:3001/api'],
      blog: ['BLOG_URL', 'http://localhost:3002/api'],
      files: ['FILES_URL', 'http://localhost:3003/api'],
      notify: ['NOTIFY_URL', 'http://localhost:3004/api'],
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
    additionalHeaders: Record<string, string> = {},
  ) {
    let response: Response;
    try {
      response = await fetch(this.base(service) + path, {
        method,
        headers: {
          ...additionalHeaders,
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
    return (await this.enrichPosts([post]))[0];
  }
  async enrichPosts<T extends Post>(posts: T[]) {
    const ids = [...new Set(posts.map((post) => post.authorId))];
    const authors = new Map(
      await Promise.all(
        ids.map(async (id) => {
          const author = await this.call<PublicUser>(
            'users',
            '/users/' + encodeURIComponent(id),
          ).catch((error) => {
            if (
              error instanceof HttpException &&
              [400, 404].includes(error.getStatus())
            )
              return null;
            throw error;
          });
          return [
            id,
            author
              ? {
                  id: author.id,
                  name: author.name,
                  email: author.email,
                  avatarId: author.avatarId,
                }
              : null,
          ] as const;
        }),
      ),
    );
    return posts.map((post) => ({
      ...post,
      isRepost: !!post.originalPostId,
      author: authors.get(post.authorId) ?? null,
    }));
  }
  async listPosts(path: string) {
    return this.enrichPosts(await this.call<Post[]>('blog', path));
  }
  async profile(id: string) {
    const [user, stats] = await Promise.all([
      this.call<PublicUser>('users', '/users/' + encodeURIComponent(id)),
      this.call<{ count: number }>(
        'blog',
        '/posts/count/' + encodeURIComponent(id),
      ),
    ]);
    return { ...user, postsCount: stats.count };
  }
  async sendNewsletter(authorization: string) {
    await this.identity(authorization);
    const response = await this.response(
      'notify',
      '/notifications/send',
      'POST',
      undefined,
      undefined,
      { 'x-cron-secret': this.config.getOrThrow<string>('NOTIFY_CRON_SECRET') },
    );
    return response.json();
  }
}
