import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Post, Comment } from '@project/shared-types';
import {
  CreatePostDto,
  CreateCommentDto,
  UpdatePostDto,
  PostQueryDto,
} from './blog.dto';
import { BlogRepository } from './blog.repository';

@Injectable()
export class BlogService {
  constructor(private readonly repository: BlogRepository) {}
  private async requirePost(id: string) {
    const post = await this.repository.find(id);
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
  async detail(id: string) {
    const post = await this.requirePost(id);
    return {
      ...post,
      isRepost: !!post.originalPostId,
      likesCount: await this.repository.countLikes(id),
      commentsCount: await this.repository.countComments(id),
    };
  }
  async list(query: PostQueryDto = {}) {
    return (await this.repository.list(query)).map((post) => ({
      ...post,
      isRepost: !!post.originalPostId,
    }));
  }
  async countPublished(authorId: string) {
    return { count: await this.repository.countPublished(authorId) };
  }
  async update(id: string, dto: UpdatePostDto) {
    const old = await this.requirePost(id);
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
      publishedAt: dto.publishedAt
        ? new Date(dto.publishedAt).toISOString()
        : old.status === 'draft' && status === 'published'
          ? new Date().toISOString()
          : old.publishedAt,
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
  async remove(id: string, userId: string) {
    if ((await this.requirePost(id)).authorId !== userId)
      throw new ForbiddenException('Только автор может удалить публикацию');
    await this.repository.delete(id);
  }
  async repost(id: string, userId: string) {
    const original = await this.requirePost(id);
    if (
      original.status !== 'published' ||
      !userId ||
      original.authorId === userId ||
      original.originalAuthorId === userId
    )
      throw new BadRequestException('Репост недоступен');
    const originalPostId = original.originalPostId ?? original.id;
    if (await this.repository.findRepost(userId, originalPostId))
      throw new ConflictException('Репост уже существует');
    const now = new Date().toISOString();
    return this.repository.save({
      ...original,
      id: randomUUID(),
      authorId: userId,
      originalPostId,
      originalAuthorId: original.originalAuthorId ?? original.authorId,
      createdAt: now,
      publishedAt: now,
    });
  }
  async comment(postId: string, dto: CreateCommentDto) {
    if (
      (await this.requirePost(postId)).status !== 'published' ||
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
    await this.repository.saveComment(comment);
    return comment;
  }
  async comments(postId: string, page: number = 1) {
    if ((await this.requirePost(postId)).status !== 'published')
      throw new NotFoundException();
    return this.repository.getComments(postId, page);
  }
  async removeComment(postId: string, id: string, userId: string) {
    const c = await this.repository.getComment(id);
    if (!c || c.postId !== postId) throw new NotFoundException();
    if (c.authorId !== userId) throw new ForbiddenException();
    await this.repository.deleteComment(id);
  }
  async like(postId: string, userId: string) {
    if ((await this.requirePost(postId)).status !== 'published' || !userId)
      throw new BadRequestException();
    await this.repository.saveLike({
      postId,
      userId,
    });
  }
  async unlike(postId: string, userId: string) {
    if ((await this.requirePost(postId)).status !== 'published')
      throw new NotFoundException();
    await this.repository.deleteLike(postId, userId);
  }
}
