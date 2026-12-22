import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Post, Comment } from '@project/shared-types';
import { CreatePostDto, CreateCommentDto, UpdatePostDto } from './blog.dto';
import { BlogRepository } from './blog.repository';

@Injectable()
export class BlogService {
  constructor(private readonly repository: BlogRepository) {}
  private requirePost(id: string) {
    const post = this.repository.find(id);
    if (!post) throw new NotFoundException('Публикация не найдена');
    return post;
  }
  private tags(tags: unknown = []) {
    if (
      !Array.isArray(tags) ||
      tags.length > 8 ||
      tags.some(
        (t) => typeof t !== 'string' || !/^\p{L}[\p{L}\p{N}_-]{2,9}$/u.test(t),
      )
    )
      throw new BadRequestException('Некорректные теги');
    return [...new Set(tags.map((t) => t.toLowerCase()))];
  }
  private validate(dto: CreatePostDto) {
    const len = (v: unknown, min: number, max: number) =>
      typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
    const url = (v: unknown) => {
      try {
        const u = new URL(String(v));
        return ['http:', 'https:'].includes(u.protocol);
      } catch {
        return false;
      }
    };
    if (
      !len(dto.authorId, 1, 100) ||
      !['video', 'text', 'quote', 'photo', 'link'].includes(dto.type) ||
      (dto.status && !['draft', 'published'].includes(dto.status))
    )
      throw new BadRequestException('Некорректные данные публикации');
    let valid = false;
    switch (dto.type) {
      case 'text':
        valid =
          len(dto.title, 20, 50) &&
          len(dto.announcement, 50, 255) &&
          len(dto.text, 100, 1024);
        break;
      case 'video':
        valid =
          len(dto.title, 20, 50) &&
          url(dto.url) &&
          [
            'youtube.com',
            'www.youtube.com',
            'youtu.be',
            'm.youtube.com',
          ].includes(new URL(dto.url).hostname);
        break;
      case 'quote':
        valid = len(dto.quote, 20, 300) && len(dto.quoteAuthor, 3, 50);
        break;
      case 'photo':
        valid = len(dto.fileId, 1, 100);
        break;
      case 'link':
        valid =
          url(dto.url) &&
          (dto.description === undefined || len(dto.description, 0, 300));
        break;
    }
    if (!valid)
      throw new BadRequestException('Некорректные поля для типа публикации');
  }
  create(dto: CreatePostDto) {
    this.validate(dto);
    const now = new Date().toISOString();
    const {
      authorId,
      type,
      status,
      title,
      announcement,
      text,
      quote,
      quoteAuthor,
      url,
      fileId,
      description,
    } = dto;
    return this.repository.save({
      id: randomUUID(),
      authorId,
      type,
      status: status ?? 'published',
      title,
      announcement,
      text,
      quote,
      quoteAuthor,
      url,
      fileId,
      description,
      tags: this.tags(dto.tags),
      createdAt: now,
      publishedAt: now,
    });
  }
  detail(id: string) {
    const post = this.requirePost(id);
    return {
      ...post,
      likesCount: [...this.repository.likes.values()].filter(
        (l) => l.postId === id,
      ).length,
      commentsCount: [...this.repository.comments.values()].filter(
        (c) => c.postId === id,
      ).length,
    };
  }
  list(
    query: {
      authorId?: string;
      type?: string;
      tag?: string;
      sort?: string;
      page?: string;
      limit?: string;
      status?: string;
      search?: string;
    } = {},
  ) {
    const page = Math.max(1, parseInt(query.page || '1', 10) || 1),
      limit = Math.min(
        25,
        Math.max(1, parseInt(query.limit || '25', 10) || 25),
      );
    const posts = this.repository
      .list()
      .filter(
        (p) =>
          p.status ===
          (query.status === 'draft' && query.authorId ? 'draft' : 'published'),
      )
      .filter((p) => !query.authorId || p.authorId === query.authorId)
      .filter((p) => !query.type || p.type === query.type)
      .filter((p) => !query.tag || p.tags.includes(query.tag.toLowerCase()))
      .filter(
        (p) =>
          !query.search ||
          p.title?.toLowerCase().includes(query.search.toLowerCase()),
      )
      .map((p) => this.detail(p.id))
      .sort((a, b) =>
        query.sort === 'likes'
          ? b.likesCount - a.likesCount
          : query.sort === 'comments'
            ? b.commentsCount - a.commentsCount
            : b.publishedAt.localeCompare(a.publishedAt),
      );
    return posts.slice((page - 1) * limit, page * limit);
  }
  update(id: string, dto: UpdatePostDto) {
    const old = this.requirePost(id);
    if (old.authorId !== dto.authorId)
      throw new ForbiddenException(
        'Только автор может редактировать публикацию',
      );
    const candidate = {
      ...old,
      ...dto,
      authorId: old.authorId,
      type: old.type,
    };
    this.validate(candidate);
    const {
      status,
      title,
      announcement,
      text,
      quote,
      quoteAuthor,
      url,
      fileId,
      description,
    } = candidate;
    return this.repository.save({
      ...old,
      status,
      title,
      announcement,
      text,
      quote,
      quoteAuthor,
      url,
      fileId,
      description,
      tags: this.tags(candidate.tags),
    });
  }
  remove(id: string, userId: string) {
    if (this.requirePost(id).authorId !== userId)
      throw new ForbiddenException('Только автор может удалить публикацию');
    this.repository.delete(id);
  }
  repost(id: string, userId: string) {
    const original = this.requirePost(id);
    if (original.status !== 'published' || !userId)
      throw new BadRequestException('Репост недоступен');
    const now = new Date().toISOString();
    return this.repository.save({
      ...original,
      id: randomUUID(),
      authorId: userId,
      originalPostId: original.id,
      createdAt: now,
      publishedAt: now,
    });
  }
  comment(postId: string, dto: CreateCommentDto) {
    if (
      this.requirePost(postId).status !== 'published' ||
      !dto.authorId ||
      typeof dto.text !== 'string' ||
      dto.text.length < 10 ||
      dto.text.length > 300
    )
      throw new BadRequestException('Некорректный комментарий');
    const comment: Comment = {
      id: randomUUID(),
      postId,
      authorId: dto.authorId,
      text: dto.text,
      createdAt: new Date().toISOString(),
    };
    this.repository.comments.set(comment.id, comment);
    return comment;
  }
  comments(postId: string, page: string = '1') {
    if (this.requirePost(postId).status !== 'published')
      throw new NotFoundException();
    const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * 50;
    return [...this.repository.comments.values()]
      .filter((c) => c.postId === postId)
      .slice(offset, offset + 50);
  }
  removeComment(postId: string, id: string, userId: string) {
    const c = this.repository.comments.get(id);
    if (!c || c.postId !== postId) throw new NotFoundException();
    if (c.authorId !== userId) throw new ForbiddenException();
    this.repository.comments.delete(id);
  }
  like(postId: string, userId: string) {
    if (this.requirePost(postId).status !== 'published' || !userId)
      throw new BadRequestException();
    this.repository.likes.set(JSON.stringify([postId, userId]), {
      postId,
      userId,
    });
  }
  unlike(postId: string, userId: string) {
    this.requirePost(postId);
    this.repository.likes.delete(JSON.stringify([postId, userId]));
  }
}
